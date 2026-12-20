from flask import Blueprint, render_template
from app.auth_yandex import login_required

bp = Blueprint("fs_game", __name__)


@bp.route("/game")
@login_required
def game():
    return render_template("fs_game.html")
