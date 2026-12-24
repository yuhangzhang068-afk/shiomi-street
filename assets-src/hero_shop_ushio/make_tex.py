"""hero_shop_ushio 的手绘贴图与招牌（清单见 assets-src/_lib/shopfront.py）。"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "_lib"))
import shopfront  # noqa: E402

shopfront.make_textures("shop_ushio", os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex_web"))
