using Microsoft.AspNetCore.Mvc;

namespace Prism.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ChordsController : ControllerBase
{
    // Maps an emotion string to a chord progression + metadata
    private static readonly Dictionary<string, ChordResponse> EmotionMap = new()
    {
        ["happy"] = new ChordResponse(
            Emotion: "happy",
            Chords: ["C", "G", "Am", "F"],
            Scale: "C Major",
            Tempo: 120,
            Description: "Bright and uplifting. Classic I-V-vi-IV progression."
        ),
        ["sad"] = new ChordResponse(
            Emotion: "sad",
            Chords: ["Am", "F", "C", "G"],
            Scale: "A Minor",
            Tempo: 72,
            Description: "Melancholic and introspective. Minor-led descent."
        ),
        ["angry"] = new ChordResponse(
            Emotion: "angry",
            Chords: ["Dm", "Bb", "Gm", "A"],
            Scale: "D Minor",
            Tempo: 140,
            Description: "Tense and dissonant. Unstable minor resolution."
        ),
        ["surprised"] = new ChordResponse(
            Emotion: "surprised",
            Chords: ["C", "E7", "Am", "Dm"],
            Scale: "C Major / A Minor",
            Tempo: 130,
            Description: "Unexpected pivot chord creates a jolt of energy."
        ),
        ["fearful"] = new ChordResponse(
            Emotion: "fearful",
            Chords: ["Am", "E", "F", "E"],
            Scale: "A Minor",
            Tempo: 85,
            Description: "Unresolved tension. The E major refuses to settle."
        ),
        ["disgusted"] = new ChordResponse(
            Emotion: "disgusted",
            Chords: ["Gm", "Eb", "Bb", "F#"],
            Scale: "G Minor",
            Tempo: 90,
            Description: "Chromatic clash creates an unsettling color."
        ),
        ["neutral"] = new ChordResponse(
            Emotion: "neutral",
            Chords: ["C", "Am", "F", "G"],
            Scale: "C Major",
            Tempo: 100,
            Description: "Balanced and steady. No strong pull in any direction."
        ),
    };

    // POST /api/chords
    // Body: { "emotion": "happy" }
    // Returns chord progression data for the given emotion
    [HttpPost]
    public IActionResult GetChords([FromBody] EmotionRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Emotion))
            return BadRequest(new { error = "Emotion is required." });

        var key = request.Emotion.ToLower().Trim();

        if (!EmotionMap.TryGetValue(key, out var response))
            return NotFound(new { error = $"No chord mapping found for emotion: {key}" });

        return Ok(response);
    }

    // GET /api/chords/emotions
    // Returns all supported emotions
    [HttpGet("emotions")]
    public IActionResult GetSupportedEmotions()
    {
        return Ok(new { emotions = EmotionMap.Keys });
    }
}

// Request body shape
public record EmotionRequest(string Emotion);

// Response shape returned to the frontend
public record ChordResponse(
    string Emotion,
    string[] Chords,
    string Scale,
    int Tempo,
    string Description
);
