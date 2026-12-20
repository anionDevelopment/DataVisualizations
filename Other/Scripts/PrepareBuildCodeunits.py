import os
import sys
from ScriptCollection.GeneralUtilities import GeneralUtilities
from ScriptCollection.ScriptCollectionCore import ScriptCollectionCore
from ScriptCollection.OCIImages.OCIImageManager import OCIImageManager
from ScriptCollection.TFCPS.TFCPS_Generic import TFCPS_Generic_CLI, TFCPS_Generic_Functions

# The logo of DataVisualizations: a pictogram of a globe (outline, meridians and parallels) on a tile. It is defined once
# here as a list of simple shapes in a coordinate-system of 64x64 units, so the vector-graphic and the raster-graphics
# always show exactly the same picture.
LOGO_NAME = "DataVisualizationsLogo"
LOGO_SIZE_IN_UNITS = 64
# The tile has the primary color of the theme of WorldExplorerWebsite (tone 40 of the azure-palette of Angular Material, see
# WorldExplorerWebsite/src/styles.scss), the globe is drawn with white lines on it.
LOGO_TILE_COLOR = "#005CBB"
LOGO_GLOBE_COLOR = "#FFFFFF"
LOGO_GLOBE_CENTER = 32
LOGO_GLOBE_RADIUS = 20
LOGO_OUTLINE_WIDTH = 4
LOGO_GRID_WIDTH = 3
# The parallels north and south of the equator are at this distance from it. Their half length is the half width of the
# globe at that height.
LOGO_PARALLEL_DISTANCE = 10
LOGO_PARALLEL_HALF_LENGTH = (LOGO_GLOBE_RADIUS ** 2 - LOGO_PARALLEL_DISTANCE ** 2) ** 0.5
LOGO_PARALLEL_LEFT = LOGO_GLOBE_CENTER - LOGO_PARALLEL_HALF_LENGTH
LOGO_PARALLEL_RIGHT = LOGO_GLOBE_CENTER + LOGO_PARALLEL_HALF_LENGTH
LOGO_NORTHERN_PARALLEL_Y = LOGO_GLOBE_CENTER - LOGO_PARALLEL_DISTANCE
LOGO_SOUTHERN_PARALLEL_Y = LOGO_GLOBE_CENTER + LOGO_PARALLEL_DISTANCE
# A shape is ("rounded-rectangle", left, top, right, bottom, radius, color), ("line", x1, y1, x2, y2, width, color) or
# ("ellipse-outline", center_x, center_y, radius_x, radius_y, width, color). The width of a line or an outline is centered
# on the geometric line, like the stroke of a vector-graphic. The shapes are painted in this order, so the outline of the
# globe is painted last and covers the ends of the meridians and parallels.
LOGO_SHAPES = [
    ("rounded-rectangle", 0, 0, 64, 64, 14, LOGO_TILE_COLOR),
    # parallels: the equator and one parallel north and south of it
    ("line", LOGO_GLOBE_CENTER - LOGO_GLOBE_RADIUS, LOGO_GLOBE_CENTER, LOGO_GLOBE_CENTER + LOGO_GLOBE_RADIUS, LOGO_GLOBE_CENTER, LOGO_GRID_WIDTH, LOGO_GLOBE_COLOR),
    ("line", LOGO_PARALLEL_LEFT, LOGO_NORTHERN_PARALLEL_Y, LOGO_PARALLEL_RIGHT, LOGO_NORTHERN_PARALLEL_Y, LOGO_GRID_WIDTH, LOGO_GLOBE_COLOR),
    ("line", LOGO_PARALLEL_LEFT, LOGO_SOUTHERN_PARALLEL_Y, LOGO_PARALLEL_RIGHT, LOGO_SOUTHERN_PARALLEL_Y, LOGO_GRID_WIDTH, LOGO_GLOBE_COLOR),
    # meridians: the central meridian and the pair of meridians which appears as ellipse
    ("line", LOGO_GLOBE_CENTER, LOGO_GLOBE_CENTER - LOGO_GLOBE_RADIUS, LOGO_GLOBE_CENTER, LOGO_GLOBE_CENTER + LOGO_GLOBE_RADIUS, LOGO_GRID_WIDTH, LOGO_GLOBE_COLOR),
    ("ellipse-outline", LOGO_GLOBE_CENTER, LOGO_GLOBE_CENTER, 9, LOGO_GLOBE_RADIUS, LOGO_GRID_WIDTH, LOGO_GLOBE_COLOR),
    # outline of the globe
    ("ellipse-outline", LOGO_GLOBE_CENTER, LOGO_GLOBE_CENTER, LOGO_GLOBE_RADIUS, LOGO_GLOBE_RADIUS, LOGO_OUTLINE_WIDTH, LOGO_GLOBE_COLOR),
]
LOGO_RASTER_SIZE_IN_PIXELS = 512
# The shapes are painted this many times larger than the result and scaled down afterwards, which gives smooth edges.
LOGO_SUPERSAMPLING_FACTOR = 4
LOGO_ICON_SIZES_IN_PIXELS = [16, 24, 32, 48, 64, 128, 256]
LOGO_JPG_BACKGROUND_COLOR = "#FFFFFF"
# The argument which makes this script only generate the logo. It is used for the call of this script inside the container,
# see generate_logo_in_container.
GENERATE_LOGO_ARGUMENT = "--generatelogo"


def format_number(number: float) -> str:
    """Formats a coordinate for the vector-graphic: without decimals if it is whole, otherwise rounded to 3 decimals, so that
    the file does not depend on the last digits of a floating-point-calculation."""
    rounded = round(number, 3)
    return str(int(rounded)) if rounded == int(rounded) else str(rounded)


def get_logo_as_svg() -> str:
    lines = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {LOGO_SIZE_IN_UNITS} {LOGO_SIZE_IN_UNITS}">']
    for shape in LOGO_SHAPES:
        if shape[0] == "rounded-rectangle":
            _, left, top, right, bottom, radius, color = shape
            lines.append(f'  <rect x="{left}" y="{top}" width="{right - left}" height="{bottom - top}" rx="{radius}" fill="{color}"/>')
        elif shape[0] == "line":
            _, x1, y1, x2, y2, width, color = shape
            lines.append(f'  <line x1="{format_number(x1)}" y1="{format_number(y1)}" x2="{format_number(x2)}" y2="{format_number(y2)}" stroke="{color}" stroke-width="{width}"/>')
        else:
            _, center_x, center_y, radius_x, radius_y, width, color = shape
            lines.append(f'  <ellipse cx="{center_x}" cy="{center_y}" rx="{radius_x}" ry="{radius_y}" fill="none" stroke="{color}" stroke-width="{width}"/>')
    lines.append("</svg>")
    return "\n".join(lines) + "\n"


def get_logo_as_image(size_in_pixels: int):
    # pillow is imported only where it is used, because it is only guaranteed to be available inside the container, see
    # run_python_script_with_pillow_in_container.
    from PIL import Image, ImageDraw  # pylint: disable=import-outside-toplevel
    painted_size = size_in_pixels * LOGO_SUPERSAMPLING_FACTOR
    scale = painted_size / LOGO_SIZE_IN_UNITS
    image = Image.new("RGBA", (painted_size, painted_size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    for shape in LOGO_SHAPES:
        if shape[0] == "rounded-rectangle":
            _, left, top, right, bottom, radius, color = shape
            # the right and the bottom edge of a rectangle of pillow belong to the rectangle, in a vector-graphic they do not.
            draw.rounded_rectangle([left * scale, top * scale, right * scale - 1, bottom * scale - 1], radius=radius * scale, fill=color)
        elif shape[0] == "line":
            _, x1, y1, x2, y2, width, color = shape
            draw.line([(x1 * scale, y1 * scale), (x2 * scale, y2 * scale)], fill=color, width=round(width * scale))
        else:
            _, center_x, center_y, radius_x, radius_y, width, color = shape
            # pillow paints the outline inside of the given box, so the box is enlarged by the half width to center the
            # outline on the ellipse like the stroke of a vector-graphic.
            half_width = width / 2
            box = [(center_x - radius_x - half_width) * scale, (center_y - radius_y - half_width) * scale,
                   (center_x + radius_x + half_width) * scale - 1, (center_y + radius_y + half_width) * scale - 1]
            draw.ellipse(box, outline=color, width=round(width * scale))
    return image.resize((size_in_pixels, size_in_pixels), Image.Resampling.LANCZOS)


def generate_logo(repository_folder: str) -> None:
    """Generates the logo of the product as vector-graphic and converts it to the raster-formats which are required
    where a vector-graphic can not be used. The result only depends on the constants above, so running this again
    writes the same files. This function requires pillow, so it has to run inside the container, see generate_logo_in_container."""
    from PIL import Image  # pylint: disable=import-outside-toplevel
    logo_folder = os.path.join(repository_folder, "Other", "Resources", "Logo")
    os.makedirs(logo_folder, exist_ok=True)
    logo_file_without_extension = os.path.join(logo_folder, LOGO_NAME)
    with open(f"{logo_file_without_extension}.svg", "w", encoding="utf-8", newline="\n") as svg_file:
        svg_file.write(get_logo_as_svg())
    logo_as_image = get_logo_as_image(LOGO_RASTER_SIZE_IN_PIXELS)
    logo_as_image.save(f"{logo_file_without_extension}.png", "PNG")
    # jpg has no transparency, so the corners of the tile get a background-color there.
    logo_on_background = Image.new("RGBA", logo_as_image.size, LOGO_JPG_BACKGROUND_COLOR)
    logo_on_background.alpha_composite(logo_as_image)
    logo_on_background.convert("RGB").save(f"{logo_file_without_extension}.jpg", "JPEG", quality=95)
    logo_as_image.save(f"{logo_file_without_extension}.ico", "ICO", sizes=[(size, size) for size in LOGO_ICON_SIZES_IN_PIXELS])


def run_python_script_with_pillow_in_container(sc: ScriptCollectionCore, oci_image_manager: OCIImageManager, repository_folder: str, python_script_file: str, script_arguments: list[str]) -> None:
    """Runs a python-script of the repository, which requires pillow, inside a container of the SCBuilder-image, which
    provides python and pillow. The whole repository is available inside the container, so the script can read and write
    every file of it; the working-directory is the folder of the script.

    The bytes of a raster-graphic which pillow writes depend on the version of pillow and of its compression-libraries.
    These versions differ between machines, but they are fixed by the tag of the image (see "SCBuilder" in
    '<repository>/.ScriptCollection/OCIImages/ImageDefinition.csv'), so a script which runs through this function writes
    the same bytes on every machine.

    This function does not depend on the product, so it can be used unchanged in every repository which implements the
    common project structure using ScriptCollection and declares the image "SCBuilder"."""
    relative_script_file: str = os.path.relpath(python_script_file, repository_folder).replace(os.sep, "/")
    GeneralUtilities.assert_condition(not relative_script_file.startswith(".."), f"The script '{python_script_file}' is not located inside the repository '{repository_folder}'.")
    image: str = oci_image_manager.get_registry_address_for_image_with_default_tag(repository_folder, "SCBuilder")
    image_address, image_tag = ScriptCollectionCore.split_image_address_and_tag(image)
    # The image is pulled explicitly because docker writes the progress of an implicit download to std-err, which would be
    # logged as an error although nothing failed.
    sc.docker_pull(image_address, image_tag)
    if sc.is_running_in_container():
        # The docker-socket of a build-container belongs to the daemon of the host, which would resolve a bind-mount on the
        # host, where the paths of this process do not exist. The volumes of this container are shared with the started
        # sibling-container instead, so the repository has exactly the path there which this process uses.
        mount_arguments: list[str] = ["--volumes-from", sc.get_own_container_id()]
        repository_folder_in_container: str = repository_folder.replace(os.sep, "/").rstrip("/")
    else:
        repository_folder_in_container = "/Workspace/Repository"
        mount_arguments = ["--volume", f"{repository_folder}:{repository_folder_in_container}"]
    # The generated files have to belong to the user who runs the build. On windows there is no such ownership.
    user_arguments: list[str] = []
    if not GeneralUtilities.current_system_is_windows():
        user_arguments = ["--user", f"{os.getuid()}:{os.getgid()}"]  # pylint: disable=no-member
    script_file_in_container: str = f"{repository_folder_in_container}/{relative_script_file}"
    container_arguments: list[str] = ["--workdir", os.path.dirname(script_file_in_container), image, "python3", script_file_in_container]
    sc.run_program_argsasarray("docker", ["run", "--rm"] + mount_arguments + user_arguments + container_arguments + script_arguments)


def generate_logo_in_container(t: TFCPS_Generic_Functions) -> None:
    """Generates the logo by running this script with GENERATE_LOGO_ARGUMENT inside a container, so that the generated files
    are identical on every machine."""
    run_python_script_with_pillow_in_container(t.sc, t.tfcps_Tools_General.oci_image_manager, t.repository_folder, os.path.abspath(__file__), [GENERATE_LOGO_ARGUMENT])


def prepare_build_codeunits():
    t: TFCPS_Generic_Functions = TFCPS_Generic_CLI().parse(__file__)
    t.tfcps_Tools_General.ensure_certificate_authority_for_development_purposes_is_generated(t.repository_folder)
    t.tfcps_Tools_General.generate_certificate_for_development_purposes_for_product(t.repository_folder)
    t.tfcps_Tools_General.generate_tasksfile_from_workspace_file(t.repository_folder)
    t.tfcps_Tools_General.generate_codeunits_overview_diagram(t.repository_folder)
    generate_logo_in_container(t)


if __name__ == "__main__":
    if sys.argv[1:] == [GENERATE_LOGO_ARGUMENT]:
        # this script is located in "<repository>/Other/Scripts".
        generate_logo(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
    else:
        prepare_build_codeunits()
