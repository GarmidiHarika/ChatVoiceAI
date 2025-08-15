import os
import logging
from groq import Groq
from dotenv import load_dotenv 

load_dotenv() 

# Initialize Groq client 
client = Groq(api_key=os.environ.get("GROQ_API_KEY"))

def process_groq_input(text: str) -> str:
    """
    Process user voice input through Groq API and return a conversational response
    
    Args:
        text (str): The user's voice input text
        
    Returns:
        str: The AI assistant's response  
    """
    try:
        # Create a conversational prompt for the voice assistant
        system_message = """You are a helpful assistant. Provide brief, direct responses that are:
        - Very concise (1-2 sentences max)
        - Clear and informative
        - Professional and friendly
        - Suitable for both text and voice output"""
        
        response = client.chat.completions.create(
            model="llama3-70b-8192",
            messages=[
                {"role": "system", "content": system_message},
                {"role": "user", "content": text}
            ],
            max_tokens=150,
            temperature=0.7
        )
        
        if response.choices and response.choices[0].message:
            return response.choices[0].message.content.strip()
        else:
            return "I'm sorry, I couldn't process that request. Could you please try again?"
        
    except Exception as e:
        logging.error(f"Error in Groq API call: {str(e)}")
        return "I'm experiencing some technical difficulties. Please try again in a moment."

def test_groq_connection():
    """Test the Groq API connection"""
    try:
        response = process_groq_input("Hello, can you hear me?")
        return True, response
    except Exception as e:
        return False, str(e)
