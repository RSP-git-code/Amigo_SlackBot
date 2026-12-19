"""Free Hugging Face Gradio Space that runs Amigo end to end:
Ollama (llama3.2:3b + the 'amigo' Modelfile) and the Node Slack bot in Socket Mode.
Secrets needed (Space settings -> Variables and secrets): SLACK_BOT_TOKEN, SLACK_APP_TOKEN.
Optional: AMIGO_FEEDBACK_URL. Nothing here is stored outside the Space."""
import os, shutil, subprocess, tarfile, threading, time, urllib.request

BASE = os.path.expanduser("~/amigo")
OLLAMA_DIR, NODE_DIR, APP_DIR, MODELS = (os.path.join(BASE, d) for d in ("ollama", "node", "app", "models"))
REPO_TAR = os.environ.get("AMIGO_REPO_TAR", "https://github.com/RSP-git-code/Amigo_SlackBot/archive/refs/heads/main.tar.gz")
NODE_URL = "https://nodejs.org/dist/v20.18.0/node-v20.18.0-linux-x64.tar.xz"
OLLAMA_URLS = [
    "https://github.com/ollama/ollama/releases/latest/download/ollama-linux-amd64.tar.zst",
    "https://github.com/ollama/ollama/releases/latest/download/ollama-linux-amd64.tgz",
]
status = ["starting"]


def say(msg):
    status[0] = msg
    print("[space]", msg, flush=True)


def download(url, dest):
    urllib.request.urlretrieve(url, dest)


def install_ollama():
    if os.path.exists(os.path.join(OLLAMA_DIR, "bin", "ollama")):
        return
    os.makedirs(OLLAMA_DIR, exist_ok=True)
    last = None
    for url in OLLAMA_URLS:
        try:
            say("downloading Ollama")
            archive = os.path.join(BASE, os.path.basename(url))
            download(url, archive)
            if archive.endswith(".zst"):
                subprocess.run(["tar", "--zstd", "-xf", archive, "-C", OLLAMA_DIR], check=True)
            else:
                with tarfile.open(archive) as t:
                    t.extractall(OLLAMA_DIR)
            os.remove(archive)
            return
        except Exception as e:  # try the next format
            last = e
    raise RuntimeError(f"could not install Ollama: {last}")


def install_node():
    if os.path.exists(os.path.join(NODE_DIR, "bin", "node")):
        return
    say("downloading Node")
    archive = os.path.join(BASE, "node.tar.xz")
    download(NODE_URL, archive)
    os.makedirs(NODE_DIR, exist_ok=True)
    with tarfile.open(archive) as t:
        for m in t.getmembers():  # strip the top folder
            m.name = m.name.split("/", 1)[1] if "/" in m.name else m.name
            if m.name:
                t.extract(m, NODE_DIR)
    os.remove(archive)


def install_app():
    shutil.rmtree(APP_DIR, ignore_errors=True)
    say("downloading Amigo")
    archive = os.path.join(BASE, "amigo.tar.gz")
    download(REPO_TAR, archive)
    tmp = os.path.join(BASE, "app_tmp")
    shutil.rmtree(tmp, ignore_errors=True)
    with tarfile.open(archive) as t:
        t.extractall(tmp)
    os.remove(archive)
    shutil.move(os.path.join(tmp, os.listdir(tmp)[0]), APP_DIR)
    env = {**os.environ, "PATH": os.path.join(NODE_DIR, "bin") + os.pathsep + os.environ["PATH"]}
    say("installing Amigo dependencies")
    subprocess.run([os.path.join(NODE_DIR, "bin", "npm"), "ci", "--omit=dev"], cwd=APP_DIR, env=env, check=True)


def start_ollama():
    env = {**os.environ, "OLLAMA_MODELS": MODELS, "OLLAMA_HOST": "127.0.0.1:11434", "OLLAMA_NUM_PARALLEL": "1", "OLLAMA_KEEP_ALIVE": "24h"}
    ollama = os.path.join(OLLAMA_DIR, "bin", "ollama")
    subprocess.Popen([ollama, "serve"], env=env)
    for _ in range(120):
        if subprocess.run([ollama, "list"], env=env, capture_output=True).returncode == 0:
            break
        time.sleep(1)
    say("downloading the model (a few minutes)")
    subprocess.run([ollama, "pull", "llama3.2:3b"], env=env, check=True)
    subprocess.run([ollama, "create", "amigo", "-f", os.path.join(APP_DIR, "Modelfile")], env=env, check=True)


def run_bot():
    env = {
        **os.environ,
        "PATH": os.path.join(NODE_DIR, "bin") + os.pathsep + os.environ["PATH"],
        "AMIGO_VOICE": "false", "AMIGO_BREATHER_PAGE": "false", "AMIGO_BREATHER_AUTOOPEN": "false",
        "AMIGO_DATA_DIR": os.path.join(BASE, "data"), "OLLAMA_URL": "http://127.0.0.1:11434",
    }
    while True:  # restart the bot if it exits
        say("bot running")
        subprocess.run([os.path.join(NODE_DIR, "bin", "node"), "src/app.js"], cwd=APP_DIR, env=env)
        say("bot stopped, restarting in 10s")
        time.sleep(10)


def boot():
    try:
        for name in ("SLACK_BOT_TOKEN", "SLACK_APP_TOKEN"):
            if not os.environ.get(name):
                say(f"missing secret {name}")
                return
        os.makedirs(BASE, exist_ok=True)
        install_ollama(); install_node(); install_app(); start_ollama(); run_bot()
    except Exception as e:
        say(f"setup failed: {e}")


threading.Thread(target=boot, daemon=True).start()

import gradio as gr  # noqa: E402

with gr.Blocks(title="Amigo") as demo:
    gr.Markdown("# ☕ Amigo\nA friendly work friend that lives in Slack. Open Slack and send it a DM.")
    box = gr.Textbox(label="Status", interactive=False)
    gr.Timer(5).tick(lambda: status[0], outputs=box)
    demo.load(lambda: status[0], outputs=box)

demo.launch(server_name="0.0.0.0", server_port=7860)
