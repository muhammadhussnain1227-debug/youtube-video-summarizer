import os
import requests
from urllib.parse import urlparse, parse_qs
from flask import Flask, request, jsonify, render_template
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)

# ── Video ID extraction ──────────────────────────────────────────────────────

def extract_video_id(url: str):
    url = url.strip()
    parsed = urlparse(url)
    hostname = parsed.hostname or ''

    if 'youtu.be' in hostname:
        video_id = parsed.path.lstrip('/').split('/')[0]
        return video_id if video_id else None

    if 'youtube.com' in hostname:
        path_parts = parsed.path.strip('/').split('/')
        if len(path_parts) >= 2 and path_parts[0] in ('shorts', 'embed', 'v'):
            return path_parts[1] if path_parts[1] else None
        qs = parse_qs(parsed.query)
        if 'v' in qs:
            return qs['v'][0]

    return None


# ── Transcript fetching ──────────────────────────────────────────────────────

def fetch_transcript(video_id: str):
    from youtube_transcript_api import YouTubeTranscriptApi
    ytt = YouTubeTranscriptApi()

    languages_to_try = [
        ['en'], ['en-US'], ['en-GB'],
        ['hi'], ['ur'], ['ar'],
        ['fr'], ['de'], ['es'], ['pt']
    ]

    last_error = None
    for lang in languages_to_try:
        try:
            fetched = ytt.fetch(video_id, languages=lang)
            transcript_text = ' '.join(snippet.text for snippet in fetched)
            return transcript_text, lang[0]
        except Exception as e:
            last_error = e
            continue

    try:
        fetched = ytt.fetch(video_id)
        transcript_text = ' '.join(snippet.text for snippet in fetched)
        return transcript_text, 'auto'
    except Exception as e:
        last_error = e

    raise ValueError(str(last_error))


# ── Video metadata via oEmbed ─────────────────────────────────────────────────

def get_video_metadata(video_id: str):
    url = f"https://www.youtube.com/watch?v={video_id}"
    oembed_url = f"https://www.youtube.com/oembed?url={url}&format=json"
    try:
        resp = requests.get(oembed_url, timeout=8)
        if resp.status_code == 200:
            data = resp.json()
            return {
                "title": data.get("title", "Unknown Title"),
                "channel": data.get("author_name", "Unknown Channel"),
                "thumbnail": f"https://img.youtube.com/vi/{video_id}/maxresdefault.jpg",
                "thumbnail_hq": f"https://img.youtube.com/vi/{video_id}/hqdefault.jpg",
            }
    except Exception:
        pass

    return {
        "title": "Unknown Title",
        "channel": "Unknown Channel",
        "thumbnail": f"https://img.youtube.com/vi/{video_id}/maxresdefault.jpg",
        "thumbnail_hq": f"https://img.youtube.com/vi/{video_id}/hqdefault.jpg",
    }


# ── Gemini summarisation ─────────────────────────────────────────────────────

MAX_CHARS = 50_000

def summarize_transcript(transcript: str, word_count: int) -> str:
    import google.generativeai as genai

    api_key = os.environ.get('GEMINI_API_KEY', '').strip()
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY not set in environment.")

    genai.configure(api_key=api_key)
    model = genai.GenerativeModel('gemini-2.5-flash')

    # Estimate duration (avg 130 words/min for spoken content)
    duration_minutes = max(1, round(word_count / 130))

    if duration_minutes < 5:
        length_instruction = "Give 4-6 concise but complete lines."
        format_instruction = "Write as plain flowing paragraphs."
    elif duration_minutes <= 15:
        length_instruction = "Give 8-12 detailed lines."
        format_instruction = "Use bullet points (•) for key points under short topic headers."
    else:
        length_instruction = "Give 12-20+ comprehensive lines."
        format_instruction = (
            "Use clear section headings like **Key Points:**, **Main Concepts:**, "
            "**Examples:**, **Conclusion:** with bullet points (•) under each."
        )

    if len(transcript) > MAX_CHARS:
        transcript = transcript[:MAX_CHARS]

    prompt = f"""You are a YouTube video summarizer. Create a detailed, well-structured summary.

Video duration: approximately {duration_minutes} minutes
Length guideline: {length_instruction}
Format guideline: {format_instruction}

Always include:
• Main topic/purpose of the video
• Important concepts or arguments
• Key examples or demonstrations shown
• Final takeaways or conclusions

Use markdown-style formatting: **bold** for headings, • for bullets.
Do NOT add preamble like "Here is the summary". Start directly.

Transcript:
{transcript}"""

    response = model.generate_content(prompt)
    return response.text.strip()


# ── Routes ────────────────────────────────────────────────────────────────────

@app.route('/')
def index():
    return render_template('index.html')


@app.route('/get_video_info', methods=['POST'])
def get_video_info():
    data = request.get_json()
    url = (data or {}).get('url', '').strip()

    if not url:
        return jsonify({'error': 'No URL provided'}), 400

    video_id = extract_video_id(url)
    if not video_id:
        return jsonify({'error': 'Invalid YouTube URL'}), 400

    meta = get_video_metadata(video_id)
    meta['video_id'] = video_id
    return jsonify(meta)


@app.route('/summarize', methods=['POST'])
def summarize():
    data = request.get_json()
    url = (data or {}).get('url', '').strip()

    if not url:
        return jsonify({'error': 'No URL provided'}), 400

    video_id = extract_video_id(url)
    if not video_id:
        return jsonify({'error': 'Invalid YouTube URL'}), 400

    try:
        transcript, lang = fetch_transcript(video_id)
    except ValueError as e:
        return jsonify({'error': f'Could not fetch transcript: {e}. Make sure the video has captions enabled.'}), 400

    word_count = len(transcript.split())

    try:
        summary = summarize_transcript(transcript, word_count)
    except RuntimeError as e:
        return jsonify({'error': str(e)}), 500

    return jsonify({
        'summary': summary,
        'word_count': word_count,
        'language': lang,
    })


if __name__ == '__main__':
    app.run(debug=True, port=5000, use_reloader=False)
