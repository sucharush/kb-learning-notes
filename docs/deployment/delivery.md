# Environment isolation and releases {#delivery}

The atlas ranked first for *night sky*. Suppose the library wants to try prioritizing books available for loan today. How can it see which books would move up without changing what readers see?

## Where does the test run? {#environments}

Start with two copies of the catalog service. Readers use the production environment (Prod). A second environment (QA) is reserved for acceptance checks. Each has its own service address, credentials and index.

A tester can open both sites on the same laptop and enter the same words. The address used for each search determines which service processes it. A test in QA leaves the live ranking alone.

::: details What does a local command test?
The same distinction applies to a command-line interface (CLI). A [direct function call](./running-service.md#_1-establish-the-direct-result) runs on the laptop. A request sent with `curl` to the QA address runs the search in QA.
:::

Here is one possible division of work. Names and the number of environments vary.

| Environment | What can we check about the ranking change? |
| --- | --- |
| Local | Does the rule score the three sample books correctly? |
| Dev | Can the page and the updated backend work together? |
| QA | Does the candidate repeatedly produce the expected order on fixed records? |
| Prod | Which verified version is serving real queries? |

**How well are these environments isolated?** Suppose QA accidentally points at the production index. Can its test identity overwrite live records? Separate settings reduce the chance of a mistake. Separate permissions limit the damage even if the connection succeeds.

## When does the new version reach readers? {#release}

Suppose the new version passed acceptance checks. To limit risk, we start it alongside the old one while the old version still receives readers' searches.

1. **Build** packages code and dependencies into a versioned image.
2. **Deploy** starts the service with that image and the target environment's settings. We can check that the new process reads the index.
3. **Release** directs readers' queries to the new version. This is when readers can first see the new ranking.

The last two steps may coincide in a simpler workflow. If the ranking looks unchanged after deployment, check which version actually served the query.

## Which steps can run automatically? {#automation}

Building and testing changes automatically as they are integrated is continuous integration (CI). Keeping each verified version ready for deployment is continuous delivery. Automatically deploying passing changes to production is continuous deployment. Both of the latter terms are often shortened to CD.

::: details What if we need another test environment?
Subnet creation, routing rules and compute resources can be described in versioned files and applied by tools. This is infrastructure as code (IaC).

Test and production can share definitions while supplying different address ranges, resources and permissions. A commit records an intended change. After applying it, check the actual environment.
:::
