from ScriptCollection.TFCPS.NodeJS.TFCPS_CodeUnitSpecific_NodeJS import TFCPS_CodeUnitSpecific_NodeJS_Functions,TFCPS_CodeUnitSpecific_NodeJS_CLI


def build():
    tf:TFCPS_CodeUnitSpecific_NodeJS_Functions=TFCPS_CodeUnitSpecific_NodeJS_CLI.parse(__file__)
    tf.build()
    #the application is built once per language into a folder of that language; the culture-chooser in the root of the
    #build-result redirects the browser into the folder of the language which fits its settings best
    tf.add_culture_chooser(tf.get_product_name(),tf.get_available_cultures_for_angular_app())
    #the maintenance-page is part of the build-result because it is a page of the website and not of the webserver
    #which serves it: WorldExplorer shows it while the maintenance-mode is switched on (see that codeunit's Usage.md).
    tf.add_maintenance_site(tf.get_product_name())


if __name__ == "__main__":
    build()
