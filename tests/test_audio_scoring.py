from app.schemas.interview import AudioFeatures
from app.services.audio.scoring import AudioScorer


def make_features(
    speech_ratio=0.75,
    speaking_rate_wpm=140.0,
    average_pause_duration=0.3,
    long_pause_count=0,
    filler_rate=0.0,
):
    return AudioFeatures(
        duration_seconds=30.0,
        speech_duration_seconds=22.5,
        silence_duration_seconds=7.5,
        speech_ratio=speech_ratio,
        word_count=70,
        speaking_rate_wpm=speaking_rate_wpm,
        pause_count=4,
        average_pause_duration=average_pause_duration,
        long_pause_count=long_pause_count,
        filler_count=0,
        filler_rate=filler_rate,
    )


def test_good_delivery_scores_high():
    features = make_features(
        speech_ratio=0.75,
        speaking_rate_wpm=140,
        average_pause_duration=0.3,
        long_pause_count=0,
        filler_rate=0.0,
    )

    result = AudioScorer().score(features)

    assert result.fluency == 100
    assert result.pacing == 100
    assert result.pause_control == 100
    assert result.filler_control == 100
    assert result.delivery_score == 100


def test_fast_speaking_reduces_pacing_score():
    features = make_features(
        speaking_rate_wpm=200
    )

    result = AudioScorer().score(features)

    assert result.pacing == 60
    assert result.delivery_score < 100


def test_slow_speaking_reduces_pacing_score():
    features = make_features(
        speaking_rate_wpm=90
    )

    result = AudioScorer().score(features)

    assert result.pacing == 60
    assert result.delivery_score < 100


def test_long_pauses_reduce_pause_control():
    features = make_features(
        average_pause_duration=0.8,
        long_pause_count=2,
    )

    result = AudioScorer().score(features)

    assert result.pause_control == 60


def test_filler_words_reduce_filler_control():
    features = make_features(
        filler_rate=0.10
    )

    result = AudioScorer().score(features)

    assert result.filler_control == 50


def test_low_speech_ratio_reduces_fluency():
    features = make_features(
        speech_ratio=0.30
    )

    result = AudioScorer().score(features)

    assert result.fluency == 50


def test_delivery_score_is_average_of_components():
    features = make_features(
        speech_ratio=0.60,
        speaking_rate_wpm=180,
        average_pause_duration=0.6,
        filler_rate=0.04,
    )

    result = AudioScorer().score(features)

    expected = (
        result.fluency
        + result.pacing
        + result.pause_control
        + result.filler_control
    ) / 4

    assert result.delivery_score == expected


def test_scores_stay_within_valid_range():
    features = make_features(
        speech_ratio=0.20,
        speaking_rate_wpm=250,
        average_pause_duration=2.0,
        long_pause_count=10,
        filler_rate=0.20,
    )

    result = AudioScorer().score(features)

    assert 0 <= result.fluency <= 100
    assert 0 <= result.pacing <= 100
    assert 0 <= result.pause_control <= 100
    assert 0 <= result.filler_control <= 100
    assert 0 <= result.delivery_score <= 100