import logging
from gemini_service import process_gemini_input, test_gemini_connection
from groq_service import process_groq_input, test_groq_connection

def process_voice_input(text: str, model: str = 'gemini') -> str:
    """
    Process user voice input through the selected AI model
    
    Args:
        text (str): The user's voice input text
        model (str): The selected AI model ('gemini' or 'groq')
        
    Returns:
        str: The AI assistant's response
    """
    try:
        if model.lower() == 'groq':
            return process_groq_input(text)
        elif model.lower() == 'gemini':
            return process_gemini_input(text)
        else:
            logging.warning(f"Unknown model '{model}', falling back to Gemini")
            return process_gemini_input(text)
            
    except Exception as e:
        logging.error(f"Error processing voice input with {model}: {str(e)}")
        # Fallback to the other model if one fails
        try:
            fallback_model = 'groq' if model.lower() == 'gemini' else 'gemini'
            logging.info(f"Trying fallback model: {fallback_model}")
            
            if fallback_model == 'groq':
                return process_groq_input(text)
            else:
                return process_gemini_input(text)
                
        except Exception as fallback_error:
            logging.error(f"Fallback model also failed: {str(fallback_error)}")
            return "I'm sorry, I'm experiencing technical difficulties with both AI services. Please try again later."

def test_all_connections():
    """Test all AI service connections"""
    results = {}
    
    # Test Gemini
    try:
        gemini_success, gemini_response = test_gemini_connection()
        results['gemini'] = {
            'available': gemini_success,
            'response': gemini_response
        }
    except Exception as e:
        results['gemini'] = {
            'available': False,
            'response': f"Error: {str(e)}"
        }
    
    # Test Groq
    try:
        groq_success, groq_response = test_groq_connection()
        results['groq'] = {
            'available': groq_success,
            'response': groq_response
        }
    except Exception as e:
        results['groq'] = {
            'available': False,
            'response': f"Error: {str(e)}"
        }
    
    return results
