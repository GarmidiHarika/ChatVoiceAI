import os
import logging
from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
from ai_service import process_voice_input
from dotenv import load_dotenv

load_dotenv()

# Configure logging
logging.basicConfig(level=logging.DEBUG)

# Create the Flask app
app = Flask(__name__)
app.secret_key = os.environ.get("SESSION_SECRET", "dev-secret-key")

# Enable CORS for all routes
CORS(app)

@app.route('/')
def index():
    """Render the main voice assistant interface"""
    return render_template('index.html')

@app.route('/api/process-voice', methods=['POST'])
def process_voice():
    """Process voice input through selected AI model"""
    try:
        data = request.get_json()
        if not data or 'text' not in data:
            return jsonify({'error': 'No text provided'}), 400
        
        user_input = data['text'].strip()
        if not user_input:
            return jsonify({'error': 'Empty text provided'}), 400
        
        # Get selected model (default to gemini)
        selected_model = data.get('model', 'gemini')
        
        # Process the input through selected AI model
        response = process_voice_input(user_input, selected_model)
        
        return jsonify({
            'success': True,
            'response': response,
            'user_input': user_input,
            'model_used': selected_model
        })
        
    except Exception as e:
        logging.error(f"Error processing voice input: {str(e)}")
        return jsonify({
            'error': f'Failed to process voice input: {str(e)}'
        }), 500

@app.route('/api/process-text', methods=['POST'])
def process_text():
    """Process text input through selected AI model"""
    try:
        data = request.get_json()
        if not data or 'text' not in data:
            return jsonify({'error': 'No text provided'}), 400
        
        user_input = data['text'].strip()
        if not user_input:
            return jsonify({'error': 'Empty text provided'}), 400
        
        # Get selected model (default to gemini)
        selected_model = data.get('model', 'gemini')
        
        # Process the input through selected AI model
        response = process_voice_input(user_input, selected_model)
        
        return jsonify({
            'success': True,
            'response': response,
            'user_input': user_input,
            'model_used': selected_model
        })
        
    except Exception as e:
        logging.error(f"Error processing text input: {str(e)}")
        return jsonify({
            'error': f'Failed to process text input: {str(e)}'
        }), 500

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'healthy', 'service': 'voice-assistant'})

@app.route('/api/models', methods=['GET'])
def get_available_models():
    """Get list of available AI models"""
    return jsonify({
        'models': [
            {'id': 'gemini', 'name': 'Google Gemini', 'description': 'Google\'s multimodal AI model'},
            {'id': 'groq', 'name': 'Groq', 'description': 'Fast inference AI model'}
        ]
    })

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
