import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const [tool] = read("../extension.json").provides.links;
const kind = (name) => tool.kinds.find((k) => k.takesOver === name);

/** at is what a place such as $.labels[*].name holds in an answer. */
const at = (answer, path) =>
  path
    .split(".")
    .slice(1)
    .reduce(
      (values, step) => {
        const [name, all] = step.split("[*]");
        const next = values.map((v) => v?.[name]);
        return all === undefined ? next : next.flat();
      },
      [answer],
    )
    .join(", ");

function match(href) {
  for (const k of tool.kinds)
    for (const pattern of k.links) {
      const re = pattern
        .replace(/[.?]/g, "\\$&")
        .replace(/\{(\w+)(\+?)\}/g, (_, name, rest) =>
          rest ? `(?<${name}>.+?)` : `(?<${name}>[^/]+)`,
        );
      const found = new RegExp(`^${re}$`).exec(href.split(/[?#]/)[0]);
      if (found) return { kind: k.takesOver, ...found.groups };
    }
}

test("the links people paste give the key of the issue", () => {
  const got = match(
    "https://acme.atlassian.net/browse/ED-1?focusedCommentId=1",
  );
  assert.deepEqual(
    { ...got },
    { kind: "jira.issue", site: "acme", key: "ED-1" },
  );
  assert.equal(match("https://acme.atlassian.net/jira/projects"), undefined);
  assert.equal(match("https://jira.example/browse/ED-1"), undefined);
});

test("Jira's answers fill the card", () => {
  const { read: call, fields, search } = kind("jira.issue");
  const answer = read("answers/issue.json");
  assert.equal(at(answer, call.map.id), "ED-1");
  assert.equal(at(answer, call.map.title), "Main order flow broken");
  assert.equal(at(answer, call.map.state), "To Do");
  assert.equal(at(answer, call.map.person), "Mia Krystof");
  assert.equal(call.map.url, "{base_url}/browse/{$.key}");
  assert.deepEqual(
    fields.map((f) => at(answer, f.path)),
    ["High", "Bug"],
  );
  const asked = call.query.fields.split(",");
  for (const path of [
    ...Object.values(call.map),
    ...fields.map((f) => f.path),
  ]) {
    const name = /^\$\.fields\.(\w+)/.exec(path)?.[1];
    if (name) assert.ok(asked.includes(name), name);
  }
  assert.equal(search.query.fields, call.query.fields);
  assert.equal(at(read("answers/search.json"), "$.issues[*].key"), "ED-1");
});

test("the key goes to the address given with it, and nowhere else", () => {
  assert.equal(tool.takesOver, "jira_cloud");
  assert.equal(tool.address, undefined);
  assert.equal(tool.hosts, undefined);
});

test("an issue is a ticket, and lists its sub-tasks", () => {
  const issue = kind("jira.issue");
  assert.equal(issue.is, "ticket");
  const [list] = issue.related;
  assert.equal(list.kind, "jira.issue");
  assert.match(list.query.jql, /^parent = "\{key\}"/);
  assert.equal(list.query.fields, issue.read.query.fields);
});

test("the steps offered are those of the issue, and Done stays", () => {
  const { lookups, actions } = kind("jira.issue");
  const [done, status] = actions;
  assert.equal(done.key, "done");
  const steps = lookups[status.params[0].optionsFrom];
  assert.equal(steps.of, undefined);
  assert.match(steps.path, /\{key\}\/transitions$/);
  const answer = read("answers/transitions.json");
  const names = answer.transitions.map((t) => at(t, steps.title));
  assert.equal(names[0], "Close Issue");
  assert.equal(at(answer.transitions[0], steps.id), "2");
});
