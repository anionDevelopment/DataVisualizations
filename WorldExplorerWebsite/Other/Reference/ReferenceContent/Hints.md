# Hints

## Requirements

- To build the codeunit in the standardized container (`scbuildcodeunits -c`): Python with the package `ScriptCollection` and Docker.
- To run the scripts of this codeunit directly on the local machine: Python with the package `ScriptCollection`, Node.js with npm, `cyclonedx-npm` (creates the BOM in `Build.py`), `docfx` (generates the reference in `GenerateReference.py`) and Docker (runs the visual-regression-tests in `RunTestcases.py` and `UpdateVisualRegressionBaselines.py` in the playwright-container).

## IDE

The recommended IDE for this codeunit is [Visual Studio Code](https://code.visualstudio.com/).
