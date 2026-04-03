# Briefly — AI YouTube Summarizer

A smart web application that generates concise, structured summaries of YouTube videos using Google's Gemini AI. Paste a YouTube link, get an instant summary! 🎯

![License](https://img.shields.io/badge/license-MIT-blue)
![Python](https://img.shields.io/badge/python-3.8+-green)
![Flask](https://img.shields.io/badge/flask-2.0+-red)

## ✨ Features

- **Instant YouTube Summaries**: Paste a YouTube link and get AI-powered summaries in seconds
- **Structured Output**: Key points and main concepts organized in an easy-to-read format
- **Dark & Light Themes**: Switch between dark and light mode based on preference
- **Video Metadata**: Automatic fetching of video title, channel name, and thumbnail
- **History Tracking**: View your past summaries in the sidebar
- **Copy to Clipboard**: One-click copy of generated summaries
- **Responsive Design**: Works seamlessly on desktop and mobile devices
- **Real-time Loading**: Step-by-step progress indicator during processing

## 🛠️ Tech Stack

**Frontend**
- HTML5
- CSS3 (Custom dark/light themes)
- Vanilla JavaScript (no frameworks)

**Backend**
- Python 3.8+
- Flask (Web framework)
- Google Gemini API
- youtube-transcript-api

**Database**
- Browser LocalStorage (for theme preferences)

## 📋 Prerequisites

- Python 3.8 or higher
- pip (Python package manager)
- Google Gemini API key
- Internet connection

## 🚀 Installation

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/briefly-webapp.git
cd briefly-webapp
```

### 2. Create Virtual Environment
```bash
# On Windows
python -m venv venv
venv\Scripts\activate

# On macOS/Linux
python3 -m venv venv
source venv/bin/activate
```

### 3. Install Dependencies
```bash
pip install -r requirements.txt
```

### 4. Set Up Environment Variables
Create a `.env` file in the root directory:
```bash
GEMINI_API_KEY=your_gemini_api_key_here
```

Get your Gemini API key from: https://aistudio.google.com/app/apikeys

### 5. Run the Application
```bash
python app.py
```

The app will be available at `http://localhost:5000`

## 📖 Usage

1. **Open the Application**: Navigate to `http://localhost:5000` in your browser
2. **Paste YouTube Link**: Enter a YouTube URL in the input field
3. **Click Summarize**: Hit the "Summarize" button
4. **View Summary**: Get an AI-generated summary with key points and main concepts
5. **Copy Summary**: Click the copy button to save the summary to clipboard
6. **Switch Themes**: Click the sun/moon icon to toggle between light and dark themes
7. **View History**: Check the sidebar to see your previous summaries

## 📁 Project Structure

```
briefly-webapp/
├── app.py                 # Flask application & routes
├── requirements.txt       # Python dependencies
├── .env                  # Environment variables (not in repo)
├── .gitignore            # Git ignore rules
├── static/
│   ├── style.css         # Styling & theme definitions
│   └── script.js         # Frontend logic
└── templates/
    └── index.html        # Main HTML template
```

## 🎨 Customization

### Change Color Scheme
Edit `static/style.css` to modify the color variables in the `:root` CSS selector for dark theme and `html.light-theme` for light theme.

### Modify AI Prompt
Update the Gemini prompt in `app.py` to change how summaries are generated.

## 🔒 Security Notes

- **Never commit `.env` file** - It contains sensitive API keys
- Keep your Gemini API key private
- Use environment variables for all sensitive data
- Consider rate limiting for production use

## ⚙️ Configuration

### Font Sizes
Font sizes are centralized in `static/style.css`. Adjust the individual font-size properties to customize text sizes across the application.

### API Rate Limiting
The app includes built-in debouncing for video metadata fetching. Adjust the `600ms` timeout in `static/script.js` if needed.

## 🐛 Troubleshooting

### Issue: "API Key not found"
- Ensure `.env` file exists in the root directory
- Check that `GEMINI_API_KEY` is properly set
- Restart the Flask server after updating `.env`

### Issue: YouTube URL not recognized
- Verify the URL is a valid YouTube link
- Supported formats: `youtube.com/watch?v=...` and `youtu.be/...`

### Issue: Transcript not available
- Some videos have transcripts disabled by the creator
- The app will show an error message in these cases

## 📦 Dependencies

- `flask` - Web framework
- `python-dotenv` - Environment variable management
- `google-generativeai` - Gemini API client
- `youtube-transcript-api` - YouTube transcript extraction

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Google Gemini AI for powering the summaries
- youtube-transcript-api for transcript extraction
- Flask community for the excellent web framework

## 📧 Support

For issues, questions, or suggestions, please open an issue on GitHub or contact the project maintainers.

## 🔄 Version History

### v1.0.0 (2026-04-03)
- Initial release
- YouTube video summarization
- Dark/Light theme toggle
- History tracking
- Responsive design

---

**Made with ❤️ for YouTube enthusiasts and productivity lovers**
