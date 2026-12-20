import csv
import json
import os
import re
from dataclasses import dataclass
from typing import Callable
from ScriptCollection.GeneralUtilities import GeneralUtilities

# Generates the aggregated data of all countries from the data which UpdateDependencies.py downloaded into the sources-folder.
#
# The list of countries of CountryInformation is the single source of truth for which countries exist and for all of their
# properties which it contains. The values of the other data-providers are only assigned to these countries, and only by the
# ISO-3166-alpha-3 country-code which every data-provider states. A value which a data-provider does not deliver for a
# country is unknown; it is not searched for in another data-provider, because then the values of one column would come from
# different sources with different definitions.

COUNTRY_DATA_FILE_NAME = "CountryData.csv"
COUNTRIES_JSON_FILE_NAME = "Countries.json"
LANGUAGES_JSON_FILE_NAME = "Languages.json"
# The csv-files of CountryInformation and the generated csv-file use the same format: columns separated by ";", the items of
# a list separated by ",", and the booleans "true" and "false".
CSV_DELIMITER = ";"
LIST_SEPARATOR = ","
BOOLEAN_TEXTS = {True: "true", False: "false"}


@dataclass(frozen=True)
class ValueType:
    """How a value of a column is written into a csv-file and how it is read from it. An unknown value (None) is an empty text."""
    to_text: Callable[[object], str]
    from_text: Callable[[str], object]


def parse_boolean(text: str) -> bool:
    for value, value_as_text in BOOLEAN_TEXTS.items():
        if text == value_as_text:
            return value
    raise ValueError(f"'{text}' is not a boolean.")


TEXT = ValueType(str, str)
INTEGER = ValueType(lambda value: str(int(value)), int)
DECIMAL = ValueType(lambda value: str(float(value)), float)
BOOLEAN = ValueType(lambda value: BOOLEAN_TEXTS[value], parse_boolean)
# A list is never unknown: an empty list is a known value (for example a country without official currency), so an empty text
# is an empty list.
TEXT_LIST = ValueType(LIST_SEPARATOR.join, lambda text: [] if text == "" else text.split(LIST_SEPARATOR))


@dataclass(frozen=True)
class Column:
    """A property of a country. It is a column of the csv-file and a property of every entry of the json-file."""
    csv_name: str
    value_type: ValueType

    def get_json_name(self) -> str:
        return self.csv_name[0].lower() + self.csv_name[1:]

    def format_for_csv(self, value) -> str:
        if value is None:
            return ""
        return self.value_type.to_text(value)

    def parse_from_csv(self, text: str):
        if text == "" and self.value_type is not TEXT_LIST:
            return None
        return self.value_type.from_text(text)


# The columns of 'Countries.csv' of CountryInformation, in the order of that file. Their meaning is described in
# 'CountryInformation/Other/Reference/ReferenceContent/Articles/GeneratedDataFiles.md' of the repository CountryInformation.
COLUMN_NAME = Column("Name", TEXT)
COLUMN_ALPHA_3 = Column("CountryCodeIso3166Alpha3", TEXT)
COLUMN_OFFICIAL_LANGUAGES = Column("OfficialLanguages", TEXT_LIST)
COLUMN_CURRENCY_CODES = Column("CurrencyCodes", TEXT_LIST)
COLUMN_CURRENCY_NAMES = Column("CurrencyNames", TEXT_LIST)
COLUMN_CURRENCY_SYMBOLS = Column("CurrencySymbols", TEXT_LIST)
COUNTRY_INFORMATION_COLUMNS = [
    COLUMN_NAME,
    Column("CountryCodeIso3166Alpha2", TEXT),
    Column("OfficialName", TEXT),
    COLUMN_ALPHA_3,
    Column("FlagEmoji", TEXT),
    Column("CountryCodeIso3166Numeric", TEXT),
    COLUMN_OFFICIAL_LANGUAGES,
    COLUMN_CURRENCY_CODES,
    COLUMN_CURRENCY_NAMES,
    COLUMN_CURRENCY_SYMBOLS,
    Column("Capitals", TEXT_LIST),
    Column("TopLevelDomains", TEXT_LIST),
    Column("CallingCodes", TEXT_LIST),
    Column("BorderingCountries", TEXT_LIST),
    Column("AreaInSquareKilometers", DECIMAL),
    Column("Landlocked", BOOLEAN),
    Column("UnitedNationsMember", BOOLEAN),
]
# The columns of 'Languages.csv' of CountryInformation, in the order of that file. The languages of the countries are referenced
# by their ISO-639-3-code, and this file provides their names.
COLUMN_LANGUAGE_ISO_639_3 = Column("LanguageCodeIso6393", TEXT)
LANGUAGE_COLUMNS = [
    Column("Name", TEXT),
    Column("LanguageCodeIso6391", TEXT),
    COLUMN_LANGUAGE_ISO_639_3,
]
COLUMN_SURFACE_AREA = Column("SurfaceAreaInSquareKilometers", DECIMAL)
COLUMN_SURFACE_AREA_YEAR = Column("SurfaceAreaYear", INTEGER)
COLUMN_POPULATION = Column("Population", INTEGER)
COLUMN_POPULATION_YEAR = Column("PopulationYear", INTEGER)
COLUMN_GDP = Column("GdpInCurrentUsDollars", DECIMAL)
COLUMN_GDP_YEAR = Column("GdpYear", INTEGER)
COLUMN_GDP_PER_CAPITA = Column("GdpPerCapitaInCurrentUsDollars", DECIMAL)
COLUMN_GDP_PER_CAPITA_YEAR = Column("GdpPerCapitaYear", INTEGER)
COLUMN_HDI = Column("HumanDevelopmentIndex", DECIMAL)
COLUMN_HDI_YEAR = Column("HumanDevelopmentIndexYear", INTEGER)
COLUMNS = COUNTRY_INFORMATION_COLUMNS + [
    COLUMN_SURFACE_AREA, COLUMN_SURFACE_AREA_YEAR,
    COLUMN_POPULATION, COLUMN_POPULATION_YEAR,
    COLUMN_GDP, COLUMN_GDP_YEAR,
    COLUMN_GDP_PER_CAPITA, COLUMN_GDP_PER_CAPITA_YEAR,
    COLUMN_HDI, COLUMN_HDI_YEAR,
]
# The world-bank-indicators and the columns of their value and of the year of their value.
WORLD_BANK_INDICATOR_COLUMNS = [
    ("AG.SRF.TOTL.K2", COLUMN_SURFACE_AREA, COLUMN_SURFACE_AREA_YEAR),
    ("SP.POP.TOTL", COLUMN_POPULATION, COLUMN_POPULATION_YEAR),
    ("NY.GDP.MKTP.CD", COLUMN_GDP, COLUMN_GDP_YEAR),
    ("NY.GDP.PCAP.CD", COLUMN_GDP_PER_CAPITA, COLUMN_GDP_PER_CAPITA_YEAR),
]


@dataclass(frozen=True)
class ValueOfYear:
    value: object
    year: int


def read_country_information_file(file: str, columns: list[Column], key_column: Column) -> list[dict]:
    """Returns the entries of a csv-file of CountryInformation, in the order of that file. Such a file has no header-line and no
    line-break after the last line. The value of the given key-column must be unique, because the entries are referenced by it."""
    with open(file, encoding="utf-8") as stream:
        lines = stream.read().split("\n")
    entries = []
    for line in lines:
        cells = line.split(CSV_DELIMITER)
        if len(cells) != len(columns):
            raise ValueError(f"The line '{line}' of '{file}' has {len(cells)} columns, but {len(columns)} columns are expected.")
        entries.append({column: column.parse_from_csv(cell) for column, cell in zip(columns, cells)})
    keys = [entry[key_column] for entry in entries]
    if len(keys) != len(set(keys)):
        raise ValueError(f"The file '{file}' contains a value of the column '{key_column.csv_name}' more than once, so its entries could not be referenced uniquely.")
    return entries


def read_countries(sources_folder: str) -> list[dict]:
    """Returns the countries of CountryInformation with all of their properties, in the order of that file."""
    countries = read_country_information_file(os.path.join(sources_folder, "CountryInformation", "Countries.csv"), COUNTRY_INFORMATION_COLUMNS, COLUMN_ALPHA_3)
    for country in countries:
        # The lists of the currencies belong together by their order. If they have different lengths, an item contains the
        # list-separator, so the lists were split wrongly.
        if len({len(country[column]) for column in [COLUMN_CURRENCY_CODES, COLUMN_CURRENCY_NAMES, COLUMN_CURRENCY_SYMBOLS]}) != 1:
            raise ValueError(f"The lists of the currencies of '{country[COLUMN_NAME]}' do not have the same number of items.")
    return countries


def read_languages(sources_folder: str) -> list[dict]:
    """Returns the languages of CountryInformation, in the order of that file."""
    return read_country_information_file(os.path.join(sources_folder, "CountryInformation", "Languages.csv"), LANGUAGE_COLUMNS, COLUMN_LANGUAGE_ISO_639_3)


def ensure_languages_of_countries_are_known(countries: list[dict], languages: list[dict]) -> None:
    """Ensures that every language of a country has a name, so that the user-interface can show the name of every language."""
    known_codes = {language[COLUMN_LANGUAGE_ISO_639_3] for language in languages}
    for country in countries:
        unknown_codes = [code for code in country[COLUMN_OFFICIAL_LANGUAGES] if code not in known_codes]
        if len(unknown_codes) != 0:
            raise ValueError(f"The languages {unknown_codes} of '{country[COLUMN_NAME]}' are not contained in the list of the languages.")


def read_world_bank_indicator(sources_folder: str, indicator: str) -> dict[str, ValueOfYear]:
    """Returns the most recent value of the indicator per alpha-3-code. Aggregates which have no alpha-3-code are left out."""
    file = os.path.join(sources_folder, "WorldBank", "Indicators", indicator, "Values.json")
    with open(file, encoding="utf-8") as stream:
        entries = json.load(stream)
    result: dict[str, ValueOfYear] = {}
    for entry in entries:
        alpha_3_code = entry["countryiso3code"]
        if alpha_3_code == "" or entry["value"] is None:
            continue
        if alpha_3_code in result:
            raise ValueError(f"The file '{file}' contains more than one value for '{alpha_3_code}'.")
        result[alpha_3_code] = ValueOfYear(entry["value"], int(entry["date"]))
    return result


def read_human_development_index(sources_folder: str) -> dict[str, ValueOfYear]:
    """Returns the most recent Human Development Index per alpha-3-code (the file contains one column "hdi_<year>" per year)."""
    folder = os.path.join(sources_folder, "HumanDevelopmentReport")
    files = [file for file in os.listdir(folder) if file.endswith(".csv")]
    if len(files) != 1:
        raise ValueError(f"The folder '{folder}' must contain exactly one csv-file, but it contains {files}.")
    with open(os.path.join(folder, files[0]), encoding="utf-8", newline="") as stream:
        rows = list(csv.DictReader(stream))
    hdi_columns = sorted((int(match.group(1)), name) for name in rows[0].keys() if (match := re.fullmatch(r"hdi_(\d{4})", name)))
    result: dict[str, ValueOfYear] = {}
    for row in rows:
        values = [ValueOfYear(float(row[name]), year) for year, name in hdi_columns if row[name] != ""]
        if len(values) != 0:
            result[row["iso3"]] = values[-1]
    return result


def collect_country_data(sources_folder: str) -> list[dict]:
    """Returns one entry per country of CountryInformation with a value (or None if it is unknown) for every column."""
    countries = read_countries(sources_folder)
    value_sources = [(read_world_bank_indicator(sources_folder, indicator), value_column, year_column) for indicator, value_column, year_column in WORLD_BANK_INDICATOR_COLUMNS]
    value_sources.append((read_human_development_index(sources_folder), COLUMN_HDI, COLUMN_HDI_YEAR))
    for country in countries:
        for values, value_column, year_column in value_sources:
            value_of_year = values.get(country[COLUMN_ALPHA_3])
            country[value_column] = None if value_of_year is None else value_of_year.value
            country[year_column] = None if value_of_year is None else value_of_year.year
    return countries


def write_country_data_csv(countries: list[dict], file: str) -> None:
    GeneralUtilities.ensure_directory_exists(os.path.dirname(file))
    with open(file, "w", encoding="utf-8", newline="") as stream:
        writer = csv.writer(stream, delimiter=CSV_DELIMITER, lineterminator="\n")
        writer.writerow([column.csv_name for column in COLUMNS])
        for country in countries:
            writer.writerow([column.format_for_csv(country[column]) for column in COLUMNS])


def write_json(content: list, json_file: str) -> None:
    with open(json_file, "w", encoding="utf-8", newline="\n") as stream:
        json.dump(content, stream, ensure_ascii=False, indent=2)
        stream.write("\n")


def convert_country_data_csv_to_json(csv_file: str, json_file: str) -> None:
    """Writes the content of the csv-file as json-list with one object per country. Every object has the same properties;
    an unknown value is null."""
    with open(csv_file, encoding="utf-8", newline="") as stream:
        rows = list(csv.DictReader(stream, delimiter=CSV_DELIMITER))
    write_json([{column.get_json_name(): column.parse_from_csv(row[column.csv_name]) for column in COLUMNS} for row in rows], json_file)


def generate_country_data(sources_folder: str, target_folder: str) -> None:
    """Generates the data of the countries (as csv- and as json-file) and the list of the languages (as json-file), by which the
    user-interface shows the name of a language which is referenced by its code."""
    countries = collect_country_data(sources_folder)
    languages = read_languages(sources_folder)
    ensure_languages_of_countries_are_known(countries, languages)
    write_json([{column.get_json_name(): language[column] for column in LANGUAGE_COLUMNS} for language in languages], os.path.join(target_folder, LANGUAGES_JSON_FILE_NAME))
    csv_file = os.path.join(target_folder, COUNTRY_DATA_FILE_NAME)
    write_country_data_csv(countries, csv_file)
    convert_country_data_csv_to_json(csv_file, os.path.join(target_folder, COUNTRIES_JSON_FILE_NAME))
