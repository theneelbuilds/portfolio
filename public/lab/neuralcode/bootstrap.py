"""Prepare the pinned Python runtime for the browser NeuralCode sandbox.

Runs inside BrowserPod's Python 3.12 preview. Native extension modules are not
available yet, so every dependency is a pinned pure-Python wheel downloaded
from files.pythonhosted.org and verified against a SHA-256 digest. Wheels are
unpacked directly into the user site-packages directory; pip is not used.
"""

import hashlib
import re
import shutil
import site
import sys
import tarfile
import tempfile
import urllib.request
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HOME = Path.home()
SITE = Path(site.getusersitepackages())
BIN = HOME / ".local" / "bin"
DOWNLOADS = Path(tempfile.gettempdir()) / "neuralcode-wheels"
SYSTEM_CA_BUNDLE = Path("/etc/ssl/certs/ca-certificates.crt")

# (name, version, filename, sha256, url)
PINS = [
    ("openai", "1.30.0", "openai-1.30.0-py3-none-any.whl", "2826be5836e87ac5f090db7c8cc3d406080357487137e963ececc237cf804f6d", "https://files.pythonhosted.org/packages/20/b3/a17023db18ff799085015f08a35d4cebc9b2b3336c53b6557443d34cd1b0/openai-1.30.0-py3-none-any.whl"),
    ("pydantic", "1.10.24", "pydantic-1.10.24-py3-none-any.whl", "093768eba26db55a88b12f3073017e3fdee319ef60d3aef5c6c04a4e484db193", "https://files.pythonhosted.org/packages/46/7f/a168d7077f85f85128aa5636abf13c804c06235c786f1881e659703899a4/pydantic-1.10.24-py3-none-any.whl"),
    ("anyio", "4.9.0", "anyio-4.9.0-py3-none-any.whl", "9f76d541cad6e36af7beb62e978876f3b41e3e04f2c1fbf0884604c0a9c4d93c", "https://files.pythonhosted.org/packages/a1/ee/48ca1a7c89ffec8b6a0c5d02b89c305671d5ffd8d3c94acf8b8c408575bb/anyio-4.9.0-py3-none-any.whl"),
    ("distro", "1.9.0", "distro-1.9.0-py3-none-any.whl", "7bffd925d65168f85027d8da9af6bddab658135b840670a223589bc0c8ef02b2", "https://files.pythonhosted.org/packages/12/b3/231ffd4ab1fc9d679809f356cebee130ac7daa00d6d6f3206dd4fd137e9e/distro-1.9.0-py3-none-any.whl"),
    ("httpx", "0.27.2", "httpx-0.27.2-py3-none-any.whl", "7bb2708e112d8fdd7829cd4243970f0c223274051cb35ee80c03301ee29a3df0", "https://files.pythonhosted.org/packages/56/95/9377bcb415797e44274b51d46e3249eba641711cf3348050f76ee7b15ffc/httpx-0.27.2-py3-none-any.whl"),
    ("httpcore", "1.0.7", "httpcore-1.0.7-py3-none-any.whl", "a3fff8f43dc260d5bd363d9f9cf1830fa3a458b332856f34282de498ed420edd", "https://files.pythonhosted.org/packages/87/f5/72347bc88306acb359581ac4d52f23c0ef445b57157adedb9aee0cd689d2/httpcore-1.0.7-py3-none-any.whl"),
    ("h11", "0.14.0", "h11-0.14.0-py3-none-any.whl", "e3fe4ac4b851c468cc8363d500db52c2ead036020723024a109d37346efaa761", "https://files.pythonhosted.org/packages/95/04/ff642e65ad6b90db43e668d70ffb6736436c7ce41fcc549f4e9472234127/h11-0.14.0-py3-none-any.whl"),
    ("sniffio", "1.3.1", "sniffio-1.3.1-py3-none-any.whl", "2f6da418d1f1e0fddd844478f41680e794e6051915791a034ff65e5f100525a2", "https://files.pythonhosted.org/packages/e9/44/75a9c9421471a6c4805dbf2356f7c181a29c1879239abab1ea2cc8f38b40/sniffio-1.3.1-py3-none-any.whl"),
    ("tqdm", "4.67.1", "tqdm-4.67.1-py3-none-any.whl", "26445eca388f82e72884e0d580d5464cd801a3ea01e63e5601bdff9ba6a48de2", "https://files.pythonhosted.org/packages/d0/30/dc54f88dd4a2b5dc8a0279bdd7270e735851848b762aeb1c1184ed1f6b14/tqdm-4.67.1-py3-none-any.whl"),
    ("typing-extensions", "4.12.2", "typing_extensions-4.12.2-py3-none-any.whl", "04e5ca0351e0f3f85c6853954072df659d0d13fac324d0072316b67d7794700d", "https://files.pythonhosted.org/packages/26/9f/ad63fc0248c5379346306f8668cda6e2e2e9c95e01216d2b8ffd9ff037d0/typing_extensions-4.12.2-py3-none-any.whl"),
    ("rich", "15.0.0", "rich-15.0.0-py3-none-any.whl", "33bd4ef74232fb73fe9279a257718407f169c09b78a87ad3d296f548e27de0bb", "https://files.pythonhosted.org/packages/82/3b/64d4899d73f91ba49a8c18a8ff3f0ea8f1c1d75481760df8c68ef5235bf5/rich-15.0.0-py3-none-any.whl"),
    ("markdown-it-py", "4.0.0", "markdown_it_py-4.0.0-py3-none-any.whl", "87327c59b172c5011896038353a81343b6754500a08cd7a4973bb48c6d578147", "https://files.pythonhosted.org/packages/94/54/e7d793b573f298e1c9013b8c4dade17d481164aa517d1d7148619c2cedbf/markdown_it_py-4.0.0-py3-none-any.whl"),
    ("mdurl", "0.1.2", "mdurl-0.1.2-py3-none-any.whl", "84008a41e51615a49fc9966191ff91509e3c40b939176e643fd50a5c2196b8f8", "https://files.pythonhosted.org/packages/b3/38/89ba8ad64ae25be8de66a6d463314cf1eb366222074cfda9ee839c56a4b4/mdurl-0.1.2-py3-none-any.whl"),
    ("pygments", "2.19.1", "pygments-2.19.1-py3-none-any.whl", "9ea1544ad55cecf4b8242fab6dd35a93bbce657034b0611ee383099054ab6d8c", "https://files.pythonhosted.org/packages/8a/0b/9fcc47d19c48b59121088dd6da2488a49d5f72dacf8262e2790a1d2c7d15/pygments-2.19.1-py3-none-any.whl"),
    ("prompt-toolkit", "3.0.53", "prompt_toolkit-3.0.53-py3-none-any.whl", "01c0891d7f9237d5e339f7d3e42cdae80b7534abb1c7c0e3352efba6231492f2", "https://files.pythonhosted.org/packages/54/6f/84908cad2d6aa5144abcf7b42709fe4fdb459bc640ec7ac5786e7693dabc/prompt_toolkit-3.0.53-py3-none-any.whl"),
    ("wcwidth", "0.2.13", "wcwidth-0.2.13-py2.py3-none-any.whl", "3da69048e4540d84af32131829ff948f1e022c1c6bdb8d6102117aac784f6859", "https://files.pythonhosted.org/packages/fd/84/fd2ba7aafacbad3c4201d395674fc6348826569da3c0937e75505ead3528/wcwidth-0.2.13-py2.py3-none-any.whl"),
    ("certifi", "2025.1.31", "certifi-2025.1.31-py3-none-any.whl", "ca78db4565a652026a4db2bcdf68f2fb589ea80d0be70e03929ed730746b84fe", "https://files.pythonhosted.org/packages/38/fc/bce832fd4fd99766c04d1ee0eead6b0ec6486fb100ae5e74c1d91292b982/certifi-2025.1.31-py3-none-any.whl"),
    ("idna", "3.10", "idna-3.10-py3-none-any.whl", "946d195a0d259cbba61165e88e65941f16e9b36ea6ddb97f00452bae8b1287d3", "https://files.pythonhosted.org/packages/76/c6/c88e154df9c4e1a2a66ccf0005a88dfb2650c1dffb6f5ce603dfbd452ce3/idna-3.10-py3-none-any.whl"),
    ("pytest", "8.3.5", "pytest-8.3.5-py3-none-any.whl", "c69214aa47deac29fad6c2a4f590b9c4a9fdb16a403176fe154b79c0b4d4d820", "https://files.pythonhosted.org/packages/30/3d/64ad57c803f1fa1e963a7946b6e0fea4a70df53c1a7fed304586539c2bac/pytest-8.3.5-py3-none-any.whl"),
    ("pluggy", "1.5.0", "pluggy-1.5.0-py3-none-any.whl", "44e1ad92c8ca002de6377e165f3e0f1be63266ab4d554740532335b9d75ea669", "https://files.pythonhosted.org/packages/88/5f/e351af9a41f866ac3f1fac4ca0613908d9a41741cfcf2228f4ad853b697d/pluggy-1.5.0-py3-none-any.whl"),
    ("iniconfig", "2.0.0", "iniconfig-2.0.0-py3-none-any.whl", "b6a85871a79d2e3b22d2d1b94ac2824226a63c6b741c88f7ae975f18b6778374", "https://files.pythonhosted.org/packages/ef/a6/62565a6e1cf69e10f5727360368e451d4b7f58beeac6173dc9db836a5b46/iniconfig-2.0.0-py3-none-any.whl"),
    ("packaging", "24.2", "packaging-24.2-py3-none-any.whl", "09abb1bccd265c01f4a3aa3f7a7db064b36514d2cba19a2f694fe6150451a759", "https://files.pythonhosted.org/packages/88/ef/eb23f262cca3c0c4eb7ab1933c3b1f03d021f2c48f54763065b6f0e321be/packaging-24.2-py3-none-any.whl"),
    # PyYAML publishes no pure-Python wheel; only its pure-Python lib/yaml tree is used.
    ("pyyaml", "6.0.3", "pyyaml-6.0.3.tar.gz", "d76623373421df22fb4cf8817020cbb7ef15c725b9d5e45f17e189bfc384190f", "https://files.pythonhosted.org/packages/05/8e/961c0007c59b8dd7729d542c61a4d537767a59645b82a0b521206e1e25c2/pyyaml-6.0.3.tar.gz"),
]

STEP_MARKER = "@@NC_STEP@@"


def step(message):
    print(f"{STEP_MARKER}{message}", flush=True)


def fetch_pinned(pin):
    name, version, filename, digest, url = pin
    destination = DOWNLOADS / filename
    if destination.exists():
        data = destination.read_bytes()
        if hashlib.sha256(data).hexdigest() == digest:
            return destination
    request = urllib.request.Request(url, headers={"User-Agent": "neuralcode-browser-demo"})
    with urllib.request.urlopen(request, timeout=90) as response:
        data = response.read()
    actual = hashlib.sha256(data).hexdigest()
    if actual != digest:
        raise RuntimeError(f"SHA-256 mismatch for {name}=={version}: {actual}")
    destination.write_bytes(data)
    return destination


def unpack_wheel(wheel):
    site_root = SITE.resolve()
    with zipfile.ZipFile(wheel) as archive:
        for name in archive.namelist():
            target = (SITE / name).resolve()
            if target != site_root and site_root not in target.parents:
                raise RuntimeError(f"Unsafe archive member in {wheel.name}")
        archive.extractall(SITE)


def unpack_yaml(sdist):
    with tarfile.open(sdist) as archive:
        try:
            archive.extractall(DOWNLOADS / "yaml-src", filter="data")
        except TypeError:
            archive.extractall(DOWNLOADS / "yaml-src")
    root = DOWNLOADS / "yaml-src"
    member = next(m for m in root.iterdir() if re.match(r"pyyaml-.*", m.name, re.I))
    source = member / "lib" / "yaml"
    if not (source / "__init__.py").exists():
        raise RuntimeError("PyYAML source tree was not found in the sdist")
    destination = SITE / "yaml"
    if destination.exists():
        shutil.rmtree(destination)
    shutil.copytree(source, destination)


def align_certifi_bundle():
    """Use the pod's system CA bundle, which the browser network trusts.

    certifi's bundled CAs fail verification for outbound HTTPS inside
    BrowserPod, while the system bundle succeeds. Pointing certifi at the
    system bundle lets httpx (and therefore the OpenAI SDK) verify OpenRouter.
    """
    bundle = SITE / "certifi" / "cacert.pem"
    if SYSTEM_CA_BUNDLE.is_file() and bundle.is_file():
        shutil.copyfile(SYSTEM_CA_BUNDLE, bundle)


def write_launcher(name, body):
    path = BIN / name
    path.write_text(body)
    path.chmod(0o755)


def main():
    DOWNLOADS.mkdir(parents=True, exist_ok=True)
    SITE.mkdir(parents=True, exist_ok=True)
    BIN.mkdir(parents=True, exist_ok=True)

    step(f"Downloading {len(PINS)} pinned packages (pure Python, SHA-256 checked)...")
    with ThreadPoolExecutor(max_workers=6) as pool:
        archives = list(pool.map(fetch_pinned, PINS))

    step("Verifying and unpacking pinned packages...")
    for pin, archive in zip(PINS, archives):
        if archive.suffix == ".whl":
            unpack_wheel(archive)
        else:
            unpack_yaml(archive)

    step("Trusting the pod CA bundle for HTTPS...")
    align_certifi_bundle()

    step("Writing launchers for NeuralCode and pytest...")
    write_launcher(
        "neuralcode",
        "#!/bin/sh\n"
        'export PYTHONPATH="$HOME/work${PYTHONPATH:+:$PYTHONPATH}"\n'
        "exec python3 -u -c 'from neuralcode.agent import main; main()' \"$@\"\n",
    )
    write_launcher("pytest", "#!/bin/sh\nexec python3 -m pytest \"$@\"\n")

    step("Runtime ready")
    print("@@NC_DONE@@", flush=True)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:  # noqa: BLE001 - print a concise error to the page
        print(f"@@NC_ERROR@@{type(error).__name__}: {error}", flush=True)
        sys.exit(1)
