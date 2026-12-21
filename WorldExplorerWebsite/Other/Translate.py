from ScriptCollection.TFCPS.NodeJS.TFCPS_CodeUnitSpecific_NodeJS import TFCPS_CodeUnitSpecific_NodeJS_Functions,TFCPS_CodeUnitSpecific_NodeJS_CLI


def translate():
    # Translates the not yet translated texts of "Other/Resources/Translations" by the translation-service which is configured on
    # this machine (see the documentation of translate_safe); without a configured service nothing is translated.
    tf:TFCPS_CodeUnitSpecific_NodeJS_Functions=TFCPS_CodeUnitSpecific_NodeJS_CLI.parse(__file__)
    tf.translate_safe()


if __name__ == "__main__":
    translate()
