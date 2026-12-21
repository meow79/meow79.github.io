import functools

import requests
from flask import Blueprint, current_app, flash, g, redirect, request, session, url_for

from app.db import get_db

bp = Blueprint("auth_yandex", __name__, url_prefix="/auth_yandex")


@bp.route("/login")
def login():
    oauth_yandex_url = (
        "https://oauth.yandex.ru/authorize?response_type=code"
        + f"&client_id={current_app.config["CLIENT_ID"]}"
    )

    return redirect(oauth_yandex_url)


@bp.route("/callback")
def callback():
    code = request.args.get("code", -1)
    if code == -1:
        flash("Не удалось авторизоваться. Попробуйте ещё раз.")
        return redirect(url_for("static", filename="index.html"))

    response_with_token = requests.post(
        url="https://oauth.yandex.ru/token",
        data={
            "grant_type": "authorization_code",
            "code": code,
            "client_id": current_app.config["CLIENT_ID"],
            "client_secret": current_app.config["CLIENT_SECRET"],
        },
    ).json()

    if response_with_token.get("error"):
        flash("Не удалось авторизоваться. Попробуйте ещё раз.")
        current_app.logger.error(
            "Не удалось получить токен:\n" + str(response_with_token)
        )
        return redirect(url_for("static", filename="index.html"))
    else:
        token = response_with_token.get("access_token")
        user = requests.get(
            url="https://login.yandex.ru/info?",
            headers={"Authorization": f"OAuth {token}"},
        ).json()

        db = get_db()
        db.execute(
            "INSERT INTO user (id, username, level) VALUES (?, ?, ?)"
            "ON CONFLICT (id) DO NOTHING",
            (user["id"], user["display_name"], 1),
        )
        db.commit()

        session.clear()
        session["user_id"] = user["id"]

        return redirect(url_for("fs_game.game"))


@bp.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("static", filename="index.html"))


@bp.before_app_request
def load_logged_in_user():
    user_id = session.get("user_id")

    if user_id is None:
        g.user = None
    else:
        db = get_db()
        g.user = db.execute("SELECT * FROM user WHERE id = (?)", (user_id,)).fetchone()


def login_required(view):
    @functools.wraps(view)
    def wrapped_view(**kwargs):
        if g.user is None:
            return redirect(url_for("auth_yandex.login"))

        return view(**kwargs)

    return wrapped_view
