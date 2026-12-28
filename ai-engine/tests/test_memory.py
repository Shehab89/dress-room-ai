"""The server has 512 MB: big pictures must not reach the detectors, or pile up."""
import threading
import time

from PIL import Image

from core import face_crop
from core.memory import picture_work


def test_detectors_get_a_small_copy():
    assert face_crop._for_detection(Image.new("RGB", (1792, 2400))).shape == (1024, 765, 3)
    assert face_crop._for_detection(Image.new("RGB", (300, 400))).shape == (400, 300, 3)


def test_picture_work_runs_one_at_a_time():
    running, most = 0, 0

    def job():
        nonlocal running, most
        with picture_work():
            running += 1
            most = max(most, running)
            time.sleep(0.02)
            running -= 1

    threads = [threading.Thread(target=job) for _ in range(4)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    assert most == 1
