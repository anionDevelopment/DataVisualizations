import os
from ScriptCollection.TFCPS.TFCPS_Generic import TFCPS_Generic_CLI, TFCPS_Generic_Functions
from ScriptCollection.TFCPS.TFCPS_CodeUnit_BuildCodeUnit import TFCPS_CodeUnit_BuildCodeUnit

# The visual-regression-tests start the frontend from its source-code. This requires files which are not committed but
# generated when building the codeunits (for example the installed npm-packages), so these codeunits are built (in this
# order) before the baselines are updated.
CODEUNITS_TO_BUILD_BEFORE_UPDATING_BASELINES = ["WorldExplorerWebsite"]


def build_codeunit(t: TFCPS_Generic_Functions, codeunit_name: str) -> None:
    # The testcases are skipped (fast-lane), because the testcases of the frontend compare the screenshots with the
    # current baselines and would therefore fail in exactly the situation in which the baselines have to be updated.
    is_pre_merge = False
    fast_lane = True
    codeunit_folder = os.path.join(t.repository_folder, codeunit_name)
    TFCPS_CodeUnit_BuildCodeUnit(codeunit_folder, t.verbosity, t.targetenvironmenttype, t.additionalargumentsfile, t.use_cache(), is_pre_merge, fast_lane).build_codeunit()


def update_visual_regression_baselines():
    t: TFCPS_Generic_Functions = TFCPS_Generic_CLI().parse(__file__)
    for codeunit_name in CODEUNITS_TO_BUILD_BEFORE_UPDATING_BASELINES:
        build_codeunit(t, codeunit_name)
    t.tfcps_Tools_General.update_visual_regression_baselines_of_all_codeunits(t.repository_folder)


if __name__ == "__main__":
    update_visual_regression_baselines()
