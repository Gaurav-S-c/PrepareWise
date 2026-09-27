from app.schemas.interview import VisionFeatures
from app.services.vision.scoring import VisionScorer


def make_features(
    face_presence_ratio=1.0,
    camera_facing_ratio=1.0,
    head_movement=0.0,
):
    return VisionFeatures(
        total_frames=100,
        face_detected_frames=int(
            face_presence_ratio * 100
        ),
        face_presence_ratio=face_presence_ratio,
        looking_toward_camera_frames=int(
            camera_facing_ratio * 100
        ),
        camera_facing_ratio=camera_facing_ratio,
        looking_away_ratio=1.0 - camera_facing_ratio,
        face_missing_ratio=1.0 - face_presence_ratio,
        head_movement=head_movement,
    )


def test_high_face_presence():
    features = make_features(
        face_presence_ratio=1.0
    )

    scores = VisionScorer().score(features)

    assert scores.face_presence == 100.0


def test_low_face_presence():
    features = make_features(
        face_presence_ratio=0.40
    )

    scores = VisionScorer().score(features)

    assert scores.face_presence == 40.0


def test_high_camera_engagement():
    features = make_features(
        camera_facing_ratio=1.0
    )

    scores = VisionScorer().score(features)

    assert scores.camera_engagement == 100.0


def test_low_camera_engagement():
    features = make_features(
        camera_facing_ratio=0.30
    )

    scores = VisionScorer().score(features)

    assert scores.camera_engagement == 40.0


def test_low_head_movement():
    features = make_features(
        head_movement=0.01
    )

    scores = VisionScorer().score(features)

    assert scores.movement_control == 100.0


def test_high_head_movement():
    features = make_features(
        head_movement=0.10
    )

    scores = VisionScorer().score(features)

    assert scores.movement_control == 40.0


def test_visual_delivery_score_is_average():
    features = make_features(
        face_presence_ratio=1.0,
        camera_facing_ratio=1.0,
        head_movement=0.01,
    )

    scores = VisionScorer().score(features)

    assert scores.visual_delivery_score == 100.0


def test_scores_are_within_valid_range():
    features = make_features(
        face_presence_ratio=0.70,
        camera_facing_ratio=0.60,
        head_movement=0.05,
    )

    scores = VisionScorer().score(features)

    assert 0 <= scores.face_presence <= 100
    assert 0 <= scores.camera_engagement <= 100
    assert 0 <= scores.movement_control <= 100
    assert 0 <= scores.visual_delivery_score <= 100