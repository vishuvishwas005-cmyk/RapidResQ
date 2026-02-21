import os
import json
import re
import google.generativeai as genai
from PIL import Image
from dotenv import load_dotenv
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView
from django.contrib.auth import get_user_model
from .serializers import CustomTokenObtainPairSerializer, UserSerializer

# Load environment variables
load_dotenv()

# Initialize Gemini
GEMINI_KEY = os.environ.get("GEMINI_API_KEY")
if GEMINI_KEY:
    genai.configure(api_key=GEMINI_KEY)
    print("AI: Gemini API is configured.")
else:
    print("AI: WARNING - GEMINI_API_KEY not found in .env")

User = get_user_model()


class HealthCheckView(APIView):
    """Simple view to check if user API is up."""
    def get(self, request):
        return Response({"status": "ok", "message": "User API is operational"})


class AmbulanceLoginView(TokenObtainPairView):
    """Login with ambulance ID (AMB001, AMB002, AMB003)."""
    serializer_class = CustomTokenObtainPairSerializer


class AmbulanceRegisterView(APIView):
    """Register/login by ambulance ID - creates user if not exists."""

    def post(self, request):
        ambulance_id = request.data.get('ambulance_id', '').strip().upper()
        if not ambulance_id or not ambulance_id.startswith('AMB'):
            return Response(
                {'error': 'Valid ambulance ID required (e.g. AMB001)'},
                status=status.HTTP_400_BAD_REQUEST
            )
        user, created = User.objects.get_or_create(
            username=ambulance_id,
            defaults={
                'role': 'ambulance',
                'ambulance_id': ambulance_id,
            }
        )
        if not created and user.role != 'ambulance':
            user.role = 'ambulance'
            user.ambulance_id = ambulance_id
            user.save()
        from rest_framework_simplejwt.tokens import RefreshToken
        refresh = RefreshToken.for_user(user)
        return Response({
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'user': UserSerializer(user).data,
        })


class AIAnalysisView(APIView):
    """
    Analyzes an uploaded accident/injury image using Google Gemini.
    Returns structured JSON for first aid and emergency info.
    """
    def post(self, request):
        image_file = request.FILES.get('image')
        user_desc = request.data.get('description', '')

        if not image_file and not user_desc:
            return Response({'error': 'Image or description is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            img = None
            if image_file:
                img = Image.open(image_file)
            
            # Use Gemini 1.5 Flash
            model = genai.GenerativeModel('gemini-1.5-flash')
            
            prompt = f"""
            Identify medical first aid advice based on the following context:
            User Description: {user_desc if user_desc else "No description provided"}
            
            Analyze the provided image (if any) and the description.
            Be concise and accurate. Return the response ONLY as a JSON object with the following structure:
            {{
                "observation": "A brief description of the injury based on photo and user input",
                "firstAid": ["Step 1...", "Step 2...", "Step 3..."],
                "instructions": "One important cautionary instruction",
                "emergencyNumbers": [
                    {{"label": "Ambulance", "number": "108"}},
                    {{"label": "Police", "number": "100"}}
                ]
            }}
            Ensure the response is valid JSON.
            """
            
            content_list = [prompt]
            if img:
                content_list.append(img)
                
            response = model.generate_content(content_list)
            
            # Safely handle response text
            if not response.candidates:
                return Response({'error': 'AI candidate list is empty. Possibly blocked by safety filters.'}, status=status.HTTP_400_BAD_REQUEST)
            
            # Use candidate content text if available
            try:
                text = response.text.strip()
            except ValueError:
                # Handle cases where response.text would raise an error (e.g. safety blocks)
                print(f"DEBUG: Gemini safety block detected: {response.prompt_feedback}")
                return Response({'error': 'AI response was blocked by safety filters. Try a different image.'}, status=status.HTTP_400_BAD_REQUEST)

            print(f"DEBUG: Gemini raw response: {text}")
            
            # Clean up the response text and extract JSON
            text = text.replace('```json', '').replace('```', '').strip()
            
            # Find the first { and the last }
            start_idx = text.find('{')
            end_idx = text.rfind('}')
            
            if start_idx != -1 and end_idx != -1:
                json_text = text[start_idx:end_idx+1]
                try:
                    analysis_data = json.loads(json_text)
                    return Response(analysis_data)
                except json.JSONDecodeError as e:
                    print(f"DEBUG: JSON parse error: {str(e)}")
            
            # Fallback if no JSON found but text has content
            if text:
                return Response({
                    "observation": "AI analysis provided text but failed to format as JSON.",
                    "firstAid": [text],
                    "instructions": "Wait for medical assistance.",
                    "emergencyNumbers": [{"label": "Ambulance", "number": "108"}]
                })

            return Response({'error': 'AI returned invalid or unparseable content'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
            
        except Exception as e:
            print(f"AI Analysis Exception: {str(e)}")
            return Response({'error': f'Backend error: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
