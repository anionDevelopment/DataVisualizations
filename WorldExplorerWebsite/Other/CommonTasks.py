from ScriptCollection.TFCPS.NodeJS.TFCPS_CodeUnitSpecific_NodeJS import TFCPS_CodeUnitSpecific_NodeJS_Functions,TFCPS_CodeUnitSpecific_NodeJS_CLI

def common_tasks():
    tf:TFCPS_CodeUnitSpecific_NodeJS_Functions=TFCPS_CodeUnitSpecific_NodeJS_CLI.parse(__file__)
    tf.do_common_tasks(tf.get_version_of_project())#codeunit-version should always be the same as project-version
    tf.tfcps_Tools_General.copy_product_resource_to_codeunit_resource_folder(tf.get_codeunit_folder(), "Logo")#the logo is delivered with the application, see the "assets"-section of angular.json
    tf.tfcps_Tools_General.copy_product_resource_to_codeunit_resource_folder(tf.get_codeunit_folder(), "CountryData")#the country-data and the languages are delivered with the application as "data/Countries.json" and "data/Languages.json", see the "assets"-section of angular.json

if __name__ == "__main__":
    common_tasks()
