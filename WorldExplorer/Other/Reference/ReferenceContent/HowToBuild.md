# How to build

This codeunit is a docker-project which contains nothing but a container-image-definition: it has no source-code of
its own and therefore no testcases either.
It is built by the command `scbuildcodeunits`, which builds the entire product including this codeunit. Building it
requires the build-result of `WorldExplorerWebsite`, which the pipeline puts into
`Other/Resources/DependentCodeUnits/WorldExplorerWebsite` before this codeunit is built - so this codeunit is always built
after `WorldExplorerWebsite`.
