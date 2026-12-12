# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#   http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.

"""Apply an Apache Ossie deployment document to a semantic model.

A reference reading of the deployment specification proposed in
apache/ossie #869 (``deployment/deployment.md``, 2026-12-02): a
deployment binds the base datasets only (those whose source is a
table), and ``naming`` says how an unmapped column name meets the
stored one: ``exact`` (the default, the normalized name unchanged),
``upper`` or ``lower``. A folding policy folds a quoted name too, so a
quoted name that keeps its case under one needs a ``columns`` entry.

The checks follow the proposal's validation stages:

* Stage 2, binding: the model reference, a binding for every base
  dataset and only those, no dataset bound twice, no duplicate map key
  and each map entry matching a column the dataset's expressions name
  (a warning when it does not). A derived dataset whose query reads the
  model's own source for a base dataset that the deployment binds to
  another relation is a warning too (a SHOULD of the proposal's stage
  2): the query is left as it is, so it reads the original table
  whatever the deployment binds. A table that is no dataset of the
  model has no binding to disagree with and gets no warning.
* Stage 3, physical resolution, with ``--catalog``: each bound relation
  exists and holds every required column under its exact stored name.

With no rejection and ``--out``, it writes the applied model: an
ordinary model whose base datasets read the bound relations. Two forms:

* ``substitute`` (the default): each column a field expression names is
  replaced in the parsed expression by its stored name, quoted (rule 5:
  never in raw text, so a string literal or a function name is left
  alone), and the source becomes the quoted identifier.
* ``view``: field expressions are left as they are and the source
  becomes a query that projects each stored column under the name the
  expressions use. The two are equivalent; ``view`` suits a consumer
  that evaluates no field expression other than a column of the same
  name, as the view expander in apache/ossie ``ost/`` does today.

Usage:
  python apply.py DEPLOYMENT [--model MODEL] [--catalog CATALOG]
                  [--form substitute|view] [--out APPLIED]

It prints the outcome (``accept`` or ``reject``) and then one line per
diagnostic, and exits 0 on accept and 1 on reject. MODEL defaults to the
deployment's ``semantic_model_ref.iri``, read from the deployment's own
directory. CATALOG is JSON: ``{"relations": [{"identifier": [...],
"columns": [...]}]}`` with exact stored names. Needs PyYAML and sqlglot.
"""

from __future__ import annotations

import argparse
import json
import sys
from dataclasses import dataclass, field
from pathlib import Path

import sqlglot
import yaml
from sqlglot import exp

DIALECT = "duckdb"
NAMING = ("exact", "upper", "lower")


@dataclass
class Diagnostic:
    level: str  # reject or warn
    stage: int
    message: str
    names: list[str] = field(default_factory=list)

    def line(self) -> str:
        where = f" [{', '.join(self.names)}]" if self.names else ""
        return f"{self.level} stage {self.stage}{where} {self.message}"


class _Loader(yaml.SafeLoader):
    """A YAML loader that records each duplicate mapping key instead of keeping the last silently."""

    duplicates: list[tuple[str, int]]


def _mapping(loader: _Loader, node: yaml.MappingNode, deep: bool = False) -> dict:
    seen: set = set()
    for key_node, _ in node.value:
        key = loader.construct_object(key_node, deep=True)
        if key in seen:
            loader.duplicates.append((str(key), key_node.start_mark.line + 1))
        seen.add(key)
    return yaml.SafeLoader.construct_mapping(loader, node, deep=deep)


_Loader.add_constructor(yaml.resolver.BaseResolver.DEFAULT_MAPPING_TAG, _mapping)


def load_yaml(text: str) -> tuple[object, list[tuple[str, int]]]:
    loader = _Loader(text)
    loader.duplicates = []
    try:
        return loader.get_single_data(), loader.duplicates
    finally:
        loader.dispose()


def quote(name: str) -> str:
    return exp.to_identifier(name, quoted=True).sql(dialect=DIALECT)


def relation_text(parts: list[str]) -> str:
    return ".".join(quote(p) for p in parts)


def parse_query(source: str) -> exp.Expression | None:
    """The source as a query, or None when it names a table."""
    try:
        tree = sqlglot.parse_one(source, read=DIALECT)
    except sqlglot.errors.ParseError:
        return None
    return tree if isinstance(tree, exp.Query) else None


def table_key(parts: list[str]) -> tuple[str, ...]:
    return tuple(p.lower() for p in parts)


def source_table(source: str) -> tuple[str, ...]:
    """The parts of a model's table source, unquoted and folded for comparison."""
    table = exp.to_table(source, dialect=DIALECT)
    return table_key([p.name for p in table.parts])


def tables_read(query: exp.Expression) -> list[exp.Table]:
    ctes = {cte.alias_or_name.lower() for cte in query.find_all(exp.CTE)}
    out, seen = [], set()
    for table in query.find_all(exp.Table):
        key = table_key([p.name for p in table.parts])
        if not table.name or (not table.db and table.name.lower() in ctes) or key in seen:
            continue
        seen.add(key)
        out.append(table)
    return out


def normalized(identifier: exp.Identifier) -> str:
    """The expression language's identity of a name: a regular identifier upper-cased, a quoted one exact."""
    return identifier.name if identifier.quoted else identifier.name.upper()


def stored(identifier: exp.Identifier, naming: str) -> str:
    """The stored name an unmapped column resolves to: its normalized name, folded when the policy folds."""
    name = normalized(identifier)
    return name.upper() if naming == "upper" else name.lower() if naming == "lower" else name


def portable(expression: object) -> str | None:
    return expression.get("sql") if isinstance(expression, dict) else None


@dataclass
class Binding:
    dataset: str
    parts: list[str]
    columns: dict[str, str]
    measures: dict[str, str]


def identifier_parts(source: object) -> list[str] | None:
    if not isinstance(source, dict) or source.get("kind") != "table":
        return None
    ident = source.get("identifier")
    if not isinstance(ident, list) or not ident:
        return None
    parts = []
    for p in ident:
        name = p.get("name") if isinstance(p, dict) else p
        if not isinstance(name, str) or not name:
            return None
        parts.append(name)
    return parts


def apply(model: dict, deployment: dict, duplicates: list[tuple[str, int]], catalog: dict | None, form: str) -> tuple[list[Diagnostic], dict | None]:
    out: list[Diagnostic] = []
    reject = lambda stage, message, *names: out.append(Diagnostic("reject", stage, message, list(names)))  # noqa: E731
    warn = lambda stage, message, *names: out.append(Diagnostic("warn", stage, message, list(names)))  # noqa: E731

    # Stage 1 and 2: the document and its bindings.
    for key, line in duplicates:
        reject(2, f"duplicate key {key} at line {line}", key)
    naming = deployment.get("naming", "exact")
    if naming not in NAMING:
        reject(1, f"naming is {naming!r}; this reading knows {', '.join(NAMING[:-1])} and {NAMING[-1]}", "naming")
    ref = deployment.get("semantic_model_ref") or {}
    if ref.get("name") != model.get("name"):
        reject(2, f"semantic_model_ref names {ref.get('name')!r}, and the model is {model.get('name')!r}", str(ref.get("name")))

    datasets = {d["name"]: d for d in model.get("datasets") or []}
    derived = {name: q for name, d in datasets.items() if (q := parse_query(d["source"])) is not None}
    base = [name for name in datasets if name not in derived]

    bindings: dict[str, Binding] = {}
    for entry in deployment.get("sources") or []:
        name = entry.get("dataset")
        if name not in datasets:
            reject(2, f"binding for {name}, which is no dataset of the model", str(name))
            continue
        if name in derived:
            reject(2, f"binding for {name}, a derived dataset: its source is a query in the model, and a deployment binds base datasets only", name)
            continue
        if name in bindings:
            reject(2, f"{name} is bound twice", name)
            continue
        parts = identifier_parts(entry.get("source"))
        if parts is None:
            reject(1, f"the source of {name} is not a table with an identifier", name)
            continue
        bindings[name] = Binding(name, parts, entry.get("columns") or {}, entry.get("measures") or {})
    named = {e.get("dataset") for e in deployment.get("sources") or []}
    for name in base:
        if name not in named:
            reject(2, f"{name} has no binding", name)

    # The required source interface: every column a field's portable expression names.
    required: dict[str, dict[str, exp.Identifier]] = {}
    for name in base:
        need: dict[str, exp.Identifier] = {}
        for f in datasets[name].get("fields") or []:
            sql = portable(f.get("expression"))
            if sql is None:
                continue
            for column in sqlglot.parse_one(sql, read=DIALECT).find_all(exp.Column):
                need.setdefault(normalized(column.this), column.this)
        required[name] = need

    for name, b in bindings.items():
        for key in b.columns:
            if key not in required[name]:
                warn(2, f"columns entry {key} of {name} matches no column its expressions name", name, key)
        for key in b.measures:
            warn(2, f"measures entry {key} of {name} matches no measure its expressions name", name, key)

    # A derived dataset's query reads tables by name. Where the deployment binds that table's dataset
    # to another relation, the binding does not reach the query, which keeps reading the original.
    owner = {source_table(datasets[n]["source"]): n for n in base}
    for name, query in derived.items():
        for table in tables_read(query):
            parts = [p.name for p in table.parts]
            text = ".".join(parts)
            b = owner.get(table_key(parts))
            if b is not None and b in bindings and table_key(bindings[b].parts) != table_key(parts):
                warn(2, f"derived dataset {name} reads {text} by name, the model's own source for {b}; the binding of {b} does not reach the query, which still reads {text}", name, text)

    # Stage 3: the bound relations and their columns, when a catalog is given.
    resolved: dict[str, dict[str, str]] = {}
    for name, b in bindings.items():
        resolved[name] = {key: b.columns.get(key, stored(ident, naming)) for key, ident in required[name].items()}
    if catalog is not None:
        relations = {tuple(r["identifier"]): set(r["columns"]) for r in catalog.get("relations", [])}
        for name, b in bindings.items():
            have = relations.get(tuple(b.parts))
            if have is None:
                reject(3, f"{name} is bound to {'.'.join(b.parts)}, which the catalog does not hold", name, ".".join(b.parts))
                continue
            for key, column in resolved[name].items():
                if column in have:
                    continue
                if key in b.columns:
                    reject(3, f"columns entry {key} of {name} names {column}, which {'.'.join(b.parts)} does not hold", name, key)
                else:
                    reject(3, f"column {key} of {name} resolves to {column} under naming {naming}, which {'.'.join(b.parts)} does not hold; it needs a columns entry", name, key)

    if any(d.level == "reject" for d in out):
        return out, None

    applied = dict(model)
    applied["datasets"] = []
    for d in model.get("datasets") or []:
        if d["name"] not in bindings:
            applied["datasets"].append(d)
            continue
        b, names = bindings[d["name"]], resolved[d["name"]]
        d = dict(d)
        if form == "view":
            projection = ", ".join(f"{quote(names[key])} AS {ident.sql(dialect=DIALECT)}" for key, ident in required[d["name"]].items())
            d["source"] = f"SELECT {projection} FROM {relation_text(b.parts)}"
        else:
            d["source"] = relation_text(b.parts)
            fields = []
            for f in d.get("fields") or []:
                sql = portable(f.get("expression"))
                if sql is not None:
                    tree = sqlglot.parse_one(sql, read=DIALECT)
                    for column in list(tree.find_all(exp.Column)):
                        column.set("this", exp.to_identifier(names[normalized(column.this)], quoted=True))
                    f = {**f, "expression": {**f["expression"], "sql": tree.sql(dialect=DIALECT)}}
                fields.append(f)
            d["fields"] = fields
        applied["datasets"].append(d)
    return out, applied


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Apply an Apache Ossie deployment document to a semantic model.")
    parser.add_argument("deployment", type=Path)
    parser.add_argument("--model", type=Path)
    parser.add_argument("--catalog", type=Path)
    parser.add_argument("--form", choices=("substitute", "view"), default="substitute")
    parser.add_argument("--out", type=Path)
    args = parser.parse_args(argv)

    deployment, duplicates = load_yaml(args.deployment.read_text(encoding="utf-8"))
    if not isinstance(deployment, dict) or "semantic_model_ref" not in deployment or "sources" not in deployment:
        print("reject\nreject stage 1 not a deployment document: it needs semantic_model_ref and sources")
        return 1
    model_path = args.model
    if model_path is None:
        iri = (deployment.get("semantic_model_ref") or {}).get("iri")
        if not iri:
            print("reject\nreject stage 2 semantic_model_ref has no iri and no --model was given")
            return 1
        model_path = args.deployment.parent / iri
    model, _ = load_yaml(model_path.read_text(encoding="utf-8"))
    catalog = json.loads(args.catalog.read_text(encoding="utf-8")) if args.catalog else None

    diagnostics, applied = apply(model, deployment, duplicates, catalog, args.form)
    print("accept" if applied is not None else "reject")
    for d in diagnostics:
        print(d.line())
    if applied is not None and args.out:
        header = f"# {model['name']} with the deployment {deployment.get('name')}, applied by apply.py ({args.form} form).\n"
        args.out.write_text(header + yaml.safe_dump(applied, sort_keys=False, allow_unicode=True, width=1000), encoding="utf-8")
    return 0 if applied is not None else 1


if __name__ == "__main__":
    sys.exit(main())
