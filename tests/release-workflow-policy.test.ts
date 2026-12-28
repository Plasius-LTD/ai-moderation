import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const workflow = readFileSync(
  resolve(process.cwd(), ".github/workflows/cd.yml"),
  "utf8",
);
const ciWorkflow = readFileSync(
  resolve(process.cwd(), ".github/workflows/ci.yml"),
  "utf8",
);

describe("npm release trust boundary", () => {
  it("runs pull requests on hosted capacity and trusted main on approved runners", () => {
    const pullRequestJob = ciWorkflow.match(/^ {2}build-test:\n(?:^ {4}.*\n|^\n)*/mu)?.[0];
    const mainJob = ciWorkflow.match(/^ {2}build-test-main:\n(?:^ {4}.*\n|^\n)*/mu)?.[0];
    expect(pullRequestJob).toMatch(/^ {4}runs-on: ubuntu-latest$/mu);
    expect(pullRequestJob).toContain("github.event.pull_request.head.repo.full_name == github.repository");
    expect(mainJob).toContain("github.event_name != 'pull_request'");
    expect(mainJob).toMatch(
      /^ {4}runs-on:\n {6}group: Public CI - Quarantined\n {6}labels: \[self-hosted, Linux, X64\]$/mu,
    );
    expect(ciWorkflow).toContain("needs: trusted_head");
    expect(
      ciWorkflow.match(/uses: \.\/\.github\/actions\/package-ci/gu),
    ).toHaveLength(2);
    expect(ciWorkflow).not.toContain("CI_RUNNER_LABELS");
  });

  it("uses hosted OIDC publication without a long-lived npm write token", () => {
    expect(workflow).toContain("runs-on: ubuntu-latest");
    expect(workflow).toContain("environment: production");
    expect(workflow).toContain("id-token: write");
    expect(workflow).toContain("npm publish");
    expect(workflow).not.toContain("NPM_TOKEN");
    expect(workflow).not.toContain("NODE_AUTH_TOKEN");
  });

  it("admits only the prepared main commit after exact successful CI", () => {
    expect(workflow).toContain("Enforce exact-main successful CI");
    expect(workflow).toContain("needs.prepare_release.outputs.commit_sha");
    expect(workflow).toContain("refs/remotes/origin/main");
    expect(workflow).toContain("-f branch=main");
    expect(workflow).toContain("-f event=push");
    expect(workflow).toContain('-f head_sha="${EXPECTED_SHA}"');
    expect(workflow).toContain("conclusion == \"success\"");
  });

  it("fails closed when the release runtime cannot use npm OIDC", () => {
    expect(workflow).toContain("Verify release runtime");
    expect(workflow).toContain('ACTUAL_NODE%%.*');
    expect(workflow).toContain('"11.5.1"');
    expect(workflow).toContain("--provenance");
  });
});
