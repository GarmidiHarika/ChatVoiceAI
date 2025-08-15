import os
import logging
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

# Initialize Gemini client
genai.configure(api_key=os.environ.get("GEMINI_API_KEY"))


def process_gemini_input(text: str) -> str:
    """
    Process user voice input through Gemini API and return a conversational response
    
    Args:
        text (str): The user's voice input text
        
    Returns:
        str: The AI assistant's response
    """
    try:
        # Create a conversational prompt for the voice assistant
        system_prompt = """You are a helpful assistant. Provide brief, direct responses that are:
        - Very concise (1-2 sentences max)
        - Clear and informative
        - Professional and friendly
        - Suitable for both text and voice output"""

        # Combine system prompt with user input
        full_prompt = f"{system_prompt}\n\nUser: {text}\n\nAssistant:"

        model = genai.GenerativeModel('gemini-2.5-flash')
        response = model.generate_content(full_prompt)

        if response.text:
            return response.text.strip()
        else:
            return "I'm sorry, I couldn't process that request. Could you please try again?"

    except Exception as e:
        logging.error(f"Error in Gemini API call: {str(e)}")
        return "I'm experiencing some technical difficulties. Please try again in a moment."


def test_gemini_connection():
    """Test the Gemini API connection"""
    try:
        response = process_gemini_input("Hello, can you hear me?")
        return True, response
    except Exception as e:
        return False, str(e)
