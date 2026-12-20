from ScriptCollection.TFCPS.NodeJS.TFCPS_CodeUnitSpecific_NodeJS import TFCPS_CodeUnitSpecific_NodeJS_Functions,TFCPS_CodeUnitSpecific_NodeJS_CLI
from ScriptCollection.TFCPS.TFCPS_VisualRegressionTests import TFCPS_VisualRegressionTests

# The part of the path (see e2e/support/PageLayout.ts) of the table of the countries and of everything it contains.
TABLE_OF_COUNTRIES_PATH = "app-country-table:nth-child(1)>div:nth-child(1)>table:nth-child(1)"


def run_testcases():
    tf:TFCPS_CodeUnitSpecific_NodeJS_Functions=TFCPS_CodeUnitSpecific_NodeJS_CLI.parse(__file__)
    tf.run_testcases()
    vrt=TFCPS_VisualRegressionTests(tf)
    vrt.run(False)
    # The two checks answer different questions: the run above compares every screenshot with the baseline of its
    # own browser (which detects a change of the user-interface), while the two checks below compare the browsers
    # with each other (which detects that a page looks different in one browser than in the others).
    vrt.check_screenshots_are_similar()
    # The cells of the table of the countries are excluded from the comparison of the browsers: every column is as wide as its
    # content, the browsers measure a text slightly differently, and over the many columns of a row these small differences add
    # up to far more than the tolerated difference, although the table looks the same in every browser. The table itself and
    # the area around it are still compared, and the screenshots still compare the table with the baseline of each browser.
    vrt.check_layouts_are_similar(paths_of_elements_to_ignore=[TABLE_OF_COUNTRIES_PATH])



if __name__ == "__main__":
    run_testcases()
