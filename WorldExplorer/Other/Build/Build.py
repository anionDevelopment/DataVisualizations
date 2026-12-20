from ScriptCollection.TFCPS.NodeJS.TFCPS_CodeUnitSpecific_NodeJS import TFCPS_CodeUnitSpecific_NodeJS_Functions,TFCPS_CodeUnitSpecific_NodeJS_CLI


def build():
    tf:TFCPS_CodeUnitSpecific_NodeJS_Functions=TFCPS_CodeUnitSpecific_NodeJS_CLI.parse(__file__)
    tf.build()
    #the maintenance-page is part of the build-result because it is a page of the website and not of the webserver
    #which serves it: WorldExplorerC shows it while the maintenance-mode is switched on (see that codeunit's Usage.md).
    tf.add_maintenance_site(tf.get_product_name())


if __name__ == "__main__":
    build()
