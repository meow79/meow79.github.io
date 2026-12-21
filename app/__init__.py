import os

from flask import Flask, redirect, url_for
from dotenv import load_dotenv
from pathlib import Path
from os import getenv


def create_app(test_config=None):
    env_path = Path(__file__).resolve().parent.parent / ".env"
    load_dotenv(dotenv_path=env_path)

    # create and configure the app
    app = Flask(__name__, instance_relative_config=True)
    app.config.from_mapping(
        SECRET_KEY="dev",
        DATABASE=os.path.join(app.instance_path, "app.sqlite"),
        CLIENT_ID=getenv("CLIENT_ID", ""),
        CLIENT_SECRET=getenv("CLIENT_SECRET", ""),
    )

    if test_config is None:
        # load the instance config, if it exists, when not testing
        app.config.from_pyfile("config.py", silent=True)
    else:
        # load the test config if passed in
        app.config.from_mapping(test_config)

    # ensure the instance folder exists
    os.makedirs(app.instance_path, exist_ok=True)

    from . import db

    db.init_app(app)

    from . import auth_yandex, fs_game

    app.register_blueprint(auth_yandex.bp)
    app.register_blueprint(fs_game.bp)

    @app.route("/")
    def index():
        return redirect(url_for("static", filename="index.html"))

    return app
