import csv
import io
import json
import math
import os
import struct
import urllib.parse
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


class Etopo2022DataSource(DataSource):
    """Downloads the elevation of the whole earth from the global relief model ETOPO 2022 of the NOAA NCEI (60 arc-second, ice
    surface: the elevation of the surface of the ice-sheets of Greenland and Antarctica). The elevation is given in meters above
    the sea-level (EGM2008), the depth of the oceans by negative values. License: the data may be used and redistributed for free,
    but is not intended for legal use, since it may contain inaccuracies (see the attribute "license" of the dataset).

    Only every n-th grid-point of the model is downloaded (the stride), because the whole model (about 0.5 GB) is much more
    precise than a globe which fills a screen can show. The ERDDAP-server of the NOAA provides that subset directly, so the whole
    model does not have to be downloaded. With the stride 30 the grid has a resolution of 0.5 degrees (720 x 360 grid-points). The
    grid-points are samples of the model and no averages, so a summit is only contained if it is next to a grid-point (the highest
    grid-point has about 6700 meters).

    The data is stored in a compact binary form instead of the downloaded CSV-file (about 12 MB), because it is delivered to the
    browser: "Elevation.bin" contains the elevation of every grid-point in whole meters as signed 16-bit integer in little-endian
    byte-order, row by row from north to south and in every row from west to east; "Elevation.json" describes the grid."""

    __dataset_address: str = "https://oceanwatch.pifsc.noaa.gov/erddap/griddap/ETOPO_2022_v1_60s"
    __stride: int = 30
    # The resolution of the model in degrees (60 arc-seconds) and the coordinates of its first and last grid-point, as stated by
    # the attribute "actual_range" of the axes of the dataset. The longitude of the dataset ranges from 0 to 360 degrees.
    __model_resolution_in_degrees: float = 1 / 60
    __first_latitude: float = -89.99166666666666
    __last_latitude: float = 89.99166666666667
    __first_longitude: float = 0.008333333333325754
    __last_longitude: float = 359.9916666666667
    __expected_number_of_columns: int = 720
    __expected_number_of_rows: int = 360
    __maximal_deviation_of_coordinate_in_degrees: float = 0.000001

    def get_folder_name(self) -> str:
        return "ETOPO2022"

    def download_to(self, target_folder: str) -> None:
        GeneralUtilities.ensure_directory_exists(target_folder)
        query = f"z[({self.__first_latitude}):{self.__stride}:({self.__last_latitude})][({self.__first_longitude}):{self.__stride}:({self.__last_longitude})]"
        address = f"{self.__dataset_address}.csv?{urllib.parse.quote(query, safe='():')}"
        rows = list(csv.reader(io.StringIO(download(address).decode("utf-8"))))
        # The first line contains the names of the columns and the second line their units.
        if rows[0] != ["latitude", "longitude", "z"] or rows[1] != ["degrees_north", "degrees_east", "meters"]:
            raise ValueError(f"The response of '{address}' does not have the expected header: {rows[0:2]}")
        elevation_by_coordinates = {(float(row[0]), self.__to_signed_longitude(float(row[1]))): self.__to_elevation(row[2]) for row in rows[2:]}
        latitudes = sorted({latitude for latitude, _ in elevation_by_coordinates}, reverse=True)
        longitudes = sorted({longitude for _, longitude in elevation_by_coordinates})
        self.__assert_grid(latitudes, longitudes, len(elevation_by_coordinates))
        values = [elevation_by_coordinates[(latitude, longitude)] for latitude in latitudes for longitude in longitudes]
        with open(os.path.join(target_folder, "Elevation.bin"), "wb") as stream:
            stream.write(struct.pack(f"<{len(values)}h", *values))
        write_json_file(os.path.join(target_folder, "Elevation.json"), {
            "source": f"{self.__dataset_address}.html",
            "description": "Elevation in meters above the sea-level (EGM2008) of the global relief model ETOPO 2022 (60 arc-second, ice surface) of the NOAA NCEI.",
            "license": "The data may be used and redistributed for free but is not intended for legal use, since it may contain inaccuracies.",
            "valueType": "int16",
            "byteOrder": "little-endian",
            "unit": "meters",
            "numberOfColumns": len(longitudes),
            "numberOfRows": len(latitudes),
            "longitudeOfFirstColumn": longitudes[0],
            "latitudeOfFirstRow": latitudes[0],
            "stepInDegrees": self.__stride * self.__model_resolution_in_degrees,
        })

    @staticmethod
    def __to_signed_longitude(longitude: float) -> float:
        """Converts a longitude from the range 0 to 360 degrees of the dataset into the range -180 to 180 degrees of the map."""
        return longitude - 360 if longitude > 180 else longitude

    @staticmethod
    def __to_elevation(value: str) -> int:
        """Returns the elevation in whole meters. Raises an error for a missing value, because the model covers the whole earth."""
        elevation = float(value)
        if math.isnan(elevation) or elevation <= -99999:
            raise ValueError(f"The elevation-model contains the missing value \"{value}\".")
        return round(elevation)

    def __assert_grid(self, latitudes: list[float], longitudes: list[float], number_of_values: int) -> None:
        """Raises an error if the downloaded grid-points do not form the expected complete grid with constant steps."""
        if len(latitudes) != self.__expected_number_of_rows or len(longitudes) != self.__expected_number_of_columns:
            raise ValueError(f"The grid has {len(longitudes)} x {len(latitudes)} instead of {self.__expected_number_of_columns} x {self.__expected_number_of_rows} grid-points.")
        if number_of_values != len(latitudes) * len(longitudes):
            raise ValueError(f"The grid contains {number_of_values} instead of {len(latitudes) * len(longitudes)} grid-points.")
        step = self.__stride * self.__model_resolution_in_degrees
        for coordinates in [latitudes, list(reversed(longitudes))]:
            for first, second in zip(coordinates, coordinates[1:]):
                if abs(first - second - step) > self.__maximal_deviation_of_coordinate_in_degrees:
                    raise ValueError(f"The grid-points {first} and {second} do not have the distance of {step} degrees.")


def get_data_sources() -> list[DataSource]:
    world_bank_indicators = [indicator for indicator, _, _ in WORLD_BANK_INDICATOR_COLUMNS]
    return [CountryInformationDataSource(), WorldBankDataSource(world_bank_indicators), HumanDevelopmentReportDataSource(), Etopo2022DataSource()]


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
