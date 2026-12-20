import json
import os
import urllib.request
from abc import ABC, abstractmethod
from ScriptCollection.GeneralUtilities import GeneralUtilities
from ScriptCollection.TFCPS.TFCPS_Generic import TFCPS_Generic_CLI, TFCPS_Generic_Functions
from CountryDataGenerator import WORLD_BANK_INDICATOR_COLUMNS, generate_country_data

# The data is downloaded once by this script and committed, so that the build does not depend on the availability of the
# data-providers and every build of a commit uses the same data.

# A generic name and not the name of the product, because the request must not reveal anything about the developer.
USER_AGENT = "DataDownloader"
TIMEOUT_IN_SECONDS = 120


def download(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=TIMEOUT_IN_SECONDS) as response:
        return response.read()


def write_json_file(file: str, content: object) -> None:
    """Writes the content formatted and with LF-line-endings, so that a later update shows only the values which really changed."""
    GeneralUtilities.ensure_directory_exists(os.path.dirname(file))
    with open(file, "w", encoding="utf-8", newline="\n") as stream:
        json.dump(content, stream, ensure_ascii=False, indent=2)
        stream.write("\n")


class DataSource(ABC):
    """A provider of data. Every data-source writes its data into its own subfolder of the sources-folder."""

    @abstractmethod
    def get_folder_name(self) -> str:
        pass

    @abstractmethod
    def download_to(self, target_folder: str) -> None:
        pass


class WorldBankDataSource(DataSource):
    """Downloads indicators of the World Development Indicators of the World Bank (license: CC BY 4.0, unless the metadata of an indicator states another license).

    For every indicator the most recent non-empty value of every country is downloaded (parameter "mrnev"), together with the
    year of that value. The countries-file is downloaded additionally, because the indicator-files also contain aggregates
    (for example "World" or "Euro area"), which can only be told apart from countries by the region "Aggregates" in that file."""

    __api_address: str = "https://api.worldbank.org/v2"
    # Larger than the number of countries and aggregates (about 300), so that every response consists of exactly one page.
    __page_size: int = 20000

    def __init__(self, indicators: list[str]):
        self.__indicators = indicators

    def get_folder_name(self) -> str:
        return "WorldBank"

    def download_to(self, target_folder: str) -> None:
        write_json_file(os.path.join(target_folder, "Countries.json"), self.__download_all_entries(f"{self.__api_address}/country?format=json&per_page={self.__page_size}"))
        for indicator in self.__indicators:
            indicator_folder = os.path.join(target_folder, "Indicators", indicator)
            write_json_file(os.path.join(indicator_folder, "Metadata.json"), self.__download_all_entries(f"{self.__api_address}/indicator/{indicator}?format=json"))
            values_address = f"{self.__api_address}/country/all/indicator/{indicator}?format=json&per_page={self.__page_size}&mrnev=1"
            write_json_file(os.path.join(indicator_folder, "Values.json"), self.__download_all_entries(values_address))

    def __download_all_entries(self, url: str) -> list:
        """Returns the entries of a response of the API, which consists of a paging-header and the entries.
        Raises an error if the response has more than one page, because then entries would be missing."""
        response = json.loads(download(url))
        if not isinstance(response, list) or len(response) != 2:
            raise ValueError(f"The response of '{url}' does not have the expected form [paging-information, entries]: {response}")
        paging = response[0]
        if int(paging["pages"]) != 1:
            raise ValueError(f"The response of '{url}' has {paging['pages']} pages, but only one page is downloaded.")
        return response[1]


class HumanDevelopmentReportDataSource(DataSource):
    """Downloads the composite indices (among them the Human Development Index) of the Human Development Report of the UNDP (license: CC BY 3.0 IGO).

    The file of one edition of the report is downloaded, because the UNDP recalculates the whole time-series with every edition, so
    values of different editions must not be mixed. To use a newer edition, its address has to be set here."""

    __address: str = "https://hdr.undp.org/sites/default/files/2025_HDR/HDR25_Composite_indices_complete_time_series.csv"

    def get_folder_name(self) -> str:
        return "HumanDevelopmentReport"

    def download_to(self, target_folder: str) -> None:
        GeneralUtilities.ensure_directory_exists(target_folder)
        target_file = os.path.join(target_folder, self.__address.rsplit("/", 1)[1])
        # The file is delivered in the encoding windows-1252 (for example "Côte d'Ivoire") and with CRLF-line-endings. It is stored
        # in UTF-8 and with LF-line-endings like every other text-file of the repository: the build normalizes the line-endings
        # of committed files, and a build must not change a committed file.
        content = download(self.__address).decode("cp1252").replace("\r\n", "\n")
        with open(target_file, "w", encoding="utf-8", newline="\n") as stream:
            stream.write(content)


class CountryInformationDataSource(DataSource):
    """Downloads the list of the independent countries and the list of the languages of CountryInformation (license: ODbL, because
    CountryInformation is based on the data of https://github.com/mledoze/countries). The list of the countries is the single source
    of truth for the countries of the country-data; the list of the languages provides the names of the languages of the countries.

    The files are stored unchanged: they are already UTF-8-encoded and have LF-line-endings."""

    __address_of_folder: str = "https://raw.githubusercontent.com/anionDevelopment/CountryInformation/refs/heads/main/CountryInformation/Other/Resources/Data"
    __file_names: list[str] = ["Countries.csv", "Languages.csv"]

    def get_folder_name(self) -> str:
        return "CountryInformation"

    def download_to(self, target_folder: str) -> None:
        GeneralUtilities.ensure_directory_exists(target_folder)
        for file_name in self.__file_names:
            with open(os.path.join(target_folder, file_name), "wb") as stream:
                stream.write(download(f"{self.__address_of_folder}/{file_name}"))


def get_data_sources() -> list[DataSource]:
    world_bank_indicators = [indicator for indicator, _, _ in WORLD_BANK_INDICATOR_COLUMNS]
    return [CountryInformationDataSource(), WorldBankDataSource(world_bank_indicators), HumanDevelopmentReportDataSource()]


def update_dependencies():
    t: TFCPS_Generic_Functions = TFCPS_Generic_CLI().parse(__file__)
    sources_folder = os.path.join(t.repository_folder, "Other", "Resources", "Sources")
    for data_source in get_data_sources():
        target_folder = os.path.join(sources_folder, data_source.get_folder_name())
        # The folder is emptied first, so that data which a data-source does not deliver anymore does not stay.
        GeneralUtilities.ensure_directory_does_not_exist(target_folder)
        data_source.download_to(target_folder)
    generate_country_data(sources_folder, os.path.join(t.repository_folder, "Other", "Resources", "CountryData"))


if __name__ == "__main__":
    update_dependencies()
