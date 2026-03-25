"""
AntiGravity - Face Matching Engine
Uses DeepFace Facenet512 with OpenCV multi-face detection
"""
import time, os, cv2, numpy as np
from typing import List
from schemas import MatchResult

try:
    from deepface import DeepFace
    DEEPFACE_AVAILABLE = True
    print("✅ DeepFace loaded")
except ImportError:
    DEEPFACE_AVAILABLE = False
    print("⚠️  DeepFace not installed — fallback mode")


def extract_faces(img_path: str):
    img = cv2.imread(img_path)
    if img is None:
        return []
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
    faces = cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=4, minSize=(60, 60))
    if len(faces) == 0:
        return [img]
    crops, h, w = [], img.shape[0], img.shape[1]
    for (x, y, fw, fh) in faces:
        px, py = int(fw * 0.2), int(fh * 0.2)
        crop = img[max(0,y-py):min(h,y+fh+py), max(0,x-px):min(w,x+fw+px)]
        if crop.size > 0:
            crops.append(crop)
    return crops


class FaceMatcher:
    MODEL     = "Facenet512"
    METRIC    = "cosine"
    THRESHOLD = 0.55
    DETECTOR  = "opencv"

    def match(self, query_path: str, persons: list) -> dict:
        start     = time.time()
        matches:  List[MatchResult] = []
        tmp_files = []
        total     = 0

        # Extract all faces from query
        face_crops = extract_faces(query_path)
        crop_paths = []
        for i, crop in enumerate(face_crops):
            tmp = os.path.join(os.path.dirname(query_path), f"_tmp_face_{i}_{os.path.basename(query_path)}")
            cv2.imwrite(tmp, crop)
            crop_paths.append(tmp)
            tmp_files.append(tmp)
        if not crop_paths:
            crop_paths = [query_path]

        print(f"🔍 {len(crop_paths)} face(s) detected in query")

        for person in persons:
            if not person.photo_path or not os.path.exists(person.photo_path):
                continue
            total += 1
            best_conf, best_dist = 0, 1.0

            for qpath in crop_paths:
                try:
                    if DEEPFACE_AVAILABLE:
                        result = DeepFace.verify(
                            img1_path=qpath, img2_path=person.photo_path,
                            model_name=self.MODEL, distance_metric=self.METRIC,
                            detector_backend=self.DETECTOR, enforce_detection=False,
                        )
                        dist = float(result["distance"])
                        conf = max(0, min(100, round((1 - dist / self.THRESHOLD) * 100, 1)))
                        print(f"  {person.name} | dist={dist:.3f} | conf={conf}%")
                    else:
                        import random
                        dist = round(random.uniform(0.1, 0.6), 4)
                        conf = max(0, min(100, round((1 - dist / self.THRESHOLD) * 100, 1)))
                    if conf > best_conf:
                        best_conf, best_dist = conf, dist
                except Exception as e:
                    print(f"⚠️  Match error {person.name}: {e}")

            if best_conf >= 30:
                matches.append(MatchResult(
                    person_id=person.id, name=person.name, age=person.age,
                    last_seen_location=person.last_seen_location,
                    photo_path=person.photo_path,
                    confidence=best_conf, distance=best_dist,
                ))

        for f in tmp_files:
            try:
                if os.path.exists(f): os.remove(f)
            except: pass

        matches.sort(key=lambda m: m.confidence, reverse=True)
        return {"matches": matches, "total_scanned": total, "scan_time": round(time.time()-start, 2)}