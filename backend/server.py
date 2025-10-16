from fastapi import FastAPI, APIRouter, HTTPException, Depends, Response, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
from jose import JWTError, jwt
import httpx
import random

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# JWT Configuration
SECRET_KEY = os.environ.get('SECRET_KEY', 'learnquest-secret-key-2025')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_DAYS = 7

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

security = HTTPBearer(auto_error=False)

# ============ MODELS ============
class UserCreate(BaseModel):
    username: str
    email: str
    password: str

class UserLogin(BaseModel):
    email: str
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    username: str
    email: str
    xp: int = 0
    level: int = 1
    streak: int = 0
    profile_pic: Optional[str] = None
    created_at: str

class Course(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    description: str
    category: str
    total_modules: int
    xp_reward: int
    is_active: bool = True

class Module(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    course_id: str
    module_number: int
    title: str
    content: str
    subtopics: List[str]

class Question(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    question_text: str
    type: str  # "mcq" or "coding"
    options: Optional[List[str]] = None
    correct_answer: str
    points: int

class Quiz(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    course_id: str
    module_id: Optional[str] = None
    title: str
    total_questions: int
    time_limit: int  # in minutes
    xp_reward: int
    questions: List[Question]

class QuizSubmission(BaseModel):
    quiz_id: str
    answers: Dict[str, str]
    time_taken: int

class QuizAttempt(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    quiz_id: str
    quiz_title: str
    score: int
    total_questions: int
    answers: Dict[str, Any]
    completed_at: str
    time_taken: int

class UserProgress(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    course_id: str
    completed_modules: List[str]
    total_xp: int
    current_module: int

# ============ AUTH HELPERS ============
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=ACCESS_TOKEN_EXPIRE_DAYS)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(request: Request, credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)):
    # Check cookie first
    token = request.cookies.get("session_token")
    
    # Fallback to Authorization header
    if not token and credentials:
        token = credentials.credentials
    
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    
    return User(**user)

# ============ AUTH ROUTES ============
@api_router.post("/auth/register")
async def register(user_data: UserCreate, response: Response):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user_id = str(uuid.uuid4())
    hashed_password = get_password_hash(user_data.password)
    
    user_doc = {
        "id": user_id,
        "username": user_data.username,
        "email": user_data.email,
        "password": hashed_password,
        "xp": 0,
        "level": 1,
        "streak": 0,
        "profile_pic": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    
    access_token = create_access_token(data={"sub": user_id})
    
    # Set httpOnly cookie
    response.set_cookie(
        key="session_token",
        value=access_token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=ACCESS_TOKEN_EXPIRE_DAYS * 24 * 60 * 60,
        path="/"
    )
    
    # Create clean response without MongoDB's _id
    user_response = {
        "id": user_doc["id"],
        "username": user_doc["username"],
        "email": user_doc["email"],
        "xp": user_doc["xp"],
        "level": user_doc["level"],
        "streak": user_doc["streak"],
        "profile_pic": user_doc["profile_pic"],
        "created_at": user_doc["created_at"]
    }
    return {"user": user_response, "token": access_token}

@api_router.post("/auth/login")
async def login(user_data: UserLogin, response: Response):
    user = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if not user or not verify_password(user_data.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    access_token = create_access_token(data={"sub": user["id"]})
    
    # Set httpOnly cookie
    response.set_cookie(
        key="session_token",
        value=access_token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=ACCESS_TOKEN_EXPIRE_DAYS * 24 * 60 * 60,
        path="/"
    )
    
    user.pop("password")
    return {"user": user, "token": access_token}

@api_router.get("/auth/session")
async def get_session(request: Request):
    session_id = request.headers.get("X-Session-ID")
    if not session_id:
        raise HTTPException(status_code=400, detail="Session ID required")
    
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_id}
            )
            response.raise_for_status()
            google_data = response.json()
        except Exception as e:
            raise HTTPException(status_code=400, detail="Invalid session")
    
    # Check if user exists
    user = await db.users.find_one({"email": google_data["email"]}, {"_id": 0})
    
    if not user:
        # Create new user
        user_id = str(uuid.uuid4())
        user = {
            "id": user_id,
            "username": google_data.get("name", google_data["email"].split("@")[0]),
            "email": google_data["email"],
            "password": "",  # No password for OAuth users
            "xp": 0,
            "level": 1,
            "streak": 0,
            "profile_pic": google_data.get("picture"),
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(user)
    
    # Create JWT token
    access_token = create_access_token(data={"sub": user["id"]})
    
    # Store session in DB
    session_doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "session_token": google_data["session_token"],
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat()
    }
    await db.sessions.insert_one(session_doc)
    
    user.pop("password", None)
    return {"user": user, "token": access_token, "session_token": google_data["session_token"]}

@api_router.post("/auth/logout")
async def logout(response: Response, current_user: User = Depends(get_current_user)):
    # Clear session from DB
    await db.sessions.delete_many({"user_id": current_user.id})
    
    # Clear cookie
    response.delete_cookie(key="session_token", path="/")
    return {"message": "Logged out successfully"}

@api_router.get("/auth/me")
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# ============ COURSE ROUTES ============
@api_router.get("/courses", response_model=List[Course])
async def get_courses():
    courses = await db.courses.find({"is_active": True}, {"_id": 0}).to_list(1000)
    return courses

@api_router.get("/courses/{course_id}")
async def get_course(course_id: str):
    course = await db.courses.find_one({"id": course_id}, {"_id": 0})
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    modules = await db.modules.find({"course_id": course_id}, {"_id": 0}).sort("module_number", 1).to_list(1000)
    course["modules"] = modules
    return course

@api_router.get("/modules/{module_id}")
async def get_module(module_id: str):
    module = await db.modules.find_one({"id": module_id}, {"_id": 0})
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
    return module

# ============ QUIZ ROUTES ============
@api_router.get("/quizzes/course/{course_id}")
async def get_course_quizzes(course_id: str):
    quizzes = await db.quizzes.find({"course_id": course_id}, {"_id": 0, "questions.correct_answer": 0}).to_list(1000)
    return quizzes

@api_router.get("/quizzes/{quiz_id}")
async def get_quiz(quiz_id: str):
    quiz = await db.quizzes.find_one({"id": quiz_id}, {"_id": 0, "questions.correct_answer": 0})
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    
    # Shuffle questions and options
    questions = quiz.get("questions", [])
    random.shuffle(questions)
    
    for q in questions:
        if q.get("options"):
            random.shuffle(q["options"])
    
    quiz["questions"] = questions
    return quiz

@api_router.post("/quizzes/{quiz_id}/submit")
async def submit_quiz(quiz_id: str, submission: QuizSubmission, current_user: User = Depends(get_current_user)):
    # Get quiz with answers
    quiz = await db.quizzes.find_one({"id": quiz_id}, {"_id": 0})
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    
    # Calculate score
    correct_answers = 0
    total_points = 0
    wrong_questions = []
    
    for question in quiz["questions"]:
        q_id = question["id"]
        correct_answer = question["correct_answer"]
        user_answer = submission.answers.get(q_id, "")
        
        if user_answer.lower().strip() == correct_answer.lower().strip():
            correct_answers += 1
            total_points += question["points"]
        else:
            wrong_questions.append({
                "question": question["question_text"],
                "user_answer": user_answer,
                "correct_answer": correct_answer
            })
    
    # Save attempt
    attempt_id = str(uuid.uuid4())
    attempt_doc = {
        "id": attempt_id,
        "user_id": current_user.id,
        "quiz_id": quiz_id,
        "quiz_title": quiz["title"],
        "score": correct_answers,
        "total_questions": len(quiz["questions"]),
        "answers": submission.answers,
        "wrong_questions": wrong_questions,
        "completed_at": datetime.now(timezone.utc).isoformat(),
        "time_taken": submission.time_taken
    }
    await db.quiz_attempts.insert_one(attempt_doc)
    
    # Update user XP
    xp_earned = total_points
    new_xp = current_user.xp + xp_earned
    new_level = (new_xp // 100) + 1
    
    await db.users.update_one(
        {"id": current_user.id},
        {"$set": {"xp": new_xp, "level": new_level}}
    )
    
    return {
        "score": correct_answers,
        "total_questions": len(quiz["questions"]),
        "xp_earned": xp_earned,
        "wrong_questions": wrong_questions,
        "attempt_id": attempt_id
    }

# ============ PROGRESS & DASHBOARD ROUTES ============
@api_router.get("/dashboard")
async def get_dashboard(current_user: User = Depends(get_current_user)):
    # Get user progress
    progress = await db.user_progress.find({"user_id": current_user.id}, {"_id": 0}).to_list(1000)
    
    # Get quiz attempts
    attempts = await db.quiz_attempts.find(
        {"user_id": current_user.id},
        {"_id": 0}
    ).sort("completed_at", -1).to_list(100)
    
    # Calculate stats
    total_quizzes = len(attempts)
    avg_score = sum([a["score"] / a["total_questions"] * 100 for a in attempts]) / total_quizzes if total_quizzes > 0 else 0
    
    # Get recent attempts for graph
    recent_attempts = attempts[:10]
    graph_data = []
    for attempt in reversed(recent_attempts):
        graph_data.append({
            "quiz": attempt["quiz_title"][:15],
            "score": round((attempt["score"] / attempt["total_questions"]) * 100, 1)
        })
    
    return {
        "user": current_user,
        "progress": progress,
        "quiz_attempts": attempts[:5],  # Latest 5
        "stats": {
            "total_quizzes": total_quizzes,
            "avg_score": round(avg_score, 1)
        },
        "graph_data": graph_data
    }

@api_router.post("/progress/update")
async def update_progress(course_id: str, module_id: str, current_user: User = Depends(get_current_user)):
    progress = await db.user_progress.find_one({"user_id": current_user.id, "course_id": course_id}, {"_id": 0})
    
    if not progress:
        progress_id = str(uuid.uuid4())
        progress_doc = {
            "id": progress_id,
            "user_id": current_user.id,
            "course_id": course_id,
            "completed_modules": [module_id],
            "total_xp": 10,
            "current_module": 1
        }
        await db.user_progress.insert_one(progress_doc)
    else:
        if module_id not in progress["completed_modules"]:
            await db.user_progress.update_one(
                {"user_id": current_user.id, "course_id": course_id},
                {
                    "$push": {"completed_modules": module_id},
                    "$inc": {"total_xp": 10, "current_module": 1}
                }
            )
    
    return {"message": "Progress updated"}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

# Initialize sample data on startup
@app.on_event("startup")
async def init_data():
    # Check if data exists
    existing_courses = await db.courses.count_documents({})
    if existing_courses > 0:
        return
    
    # Create Python course
    course_id = str(uuid.uuid4())
    python_course = {
        "id": course_id,
        "name": "Python",
        "description": "Master Python programming from basics to advanced",
        "category": "Programming",
        "total_modules": 5,
        "xp_reward": 500,
        "is_active": True
    }
    await db.courses.insert_one(python_course)
    
    # Create modules
    modules_data = [
        {"id": str(uuid.uuid4()), "course_id": course_id, "module_number": 1, "title": "Python Basics", "content": "# Python Basics\n\nPython is a high-level, interpreted programming language known for its simplicity and readability.\n\n## Variables and Data Types\n\nPython supports various data types including integers, floats, strings, and booleans.\n\n```python\n# Variable declaration\nname = 'LearnQuest'\nage = 25\nheight = 5.9\nis_student = True\n```\n\n## Basic Operations\n\n- Arithmetic: +, -, *, /, //, %, **\n- Comparison: ==, !=, <, >, <=, >=\n- Logical: and, or, not", "subtopics": ["Variables", "Data Types", "Operators", "Input/Output"]},
        {"id": str(uuid.uuid4()), "course_id": course_id, "module_number": 2, "title": "Control Flow", "content": "# Control Flow\n\nControl flow statements help you control the execution flow of your program.\n\n## If-Else Statements\n\n```python\nage = 18\nif age >= 18:\n    print('Adult')\nelse:\n    print('Minor')\n```\n\n## Loops\n\n### For Loop\n```python\nfor i in range(5):\n    print(i)\n```\n\n### While Loop\n```python\ncount = 0\nwhile count < 5:\n    print(count)\n    count += 1\n```", "subtopics": ["If-Else", "For Loops", "While Loops", "Break and Continue"]},
        {"id": str(uuid.uuid4()), "course_id": course_id, "module_number": 3, "title": "Functions", "content": "# Functions\n\nFunctions are reusable blocks of code that perform specific tasks.\n\n## Defining Functions\n\n```python\ndef greet(name):\n    return f'Hello, {name}!'\n\nprint(greet('LearnQuest'))\n```\n\n## Function Arguments\n\n- Positional arguments\n- Keyword arguments\n- Default arguments\n- Variable-length arguments (*args, **kwargs)", "subtopics": ["Function Definition", "Arguments", "Return Values", "Lambda Functions"]},
        {"id": str(uuid.uuid4()), "course_id": course_id, "module_number": 4, "title": "Data Structures", "content": "# Data Structures\n\nPython provides built-in data structures for organizing data.\n\n## Lists\n```python\nfruits = ['apple', 'banana', 'cherry']\nfruits.append('orange')\n```\n\n## Dictionaries\n```python\nstudent = {\n    'name': 'John',\n    'age': 20,\n    'courses': ['Math', 'CS']\n}\n```\n\n## Tuples and Sets\n- Tuples: Immutable sequences\n- Sets: Unordered collections of unique elements", "subtopics": ["Lists", "Dictionaries", "Tuples", "Sets"]},
        {"id": str(uuid.uuid4()), "course_id": course_id, "module_number": 5, "title": "File Handling", "content": "# File Handling\n\nLearn to read from and write to files in Python.\n\n## Reading Files\n```python\nwith open('file.txt', 'r') as f:\n    content = f.read()\n    print(content)\n```\n\n## Writing Files\n```python\nwith open('output.txt', 'w') as f:\n    f.write('Hello, World!')\n```\n\n## File Modes\n- 'r': Read mode\n- 'w': Write mode\n- 'a': Append mode\n- 'r+': Read and write", "subtopics": ["Reading Files", "Writing Files", "File Modes", "Exception Handling"]}
    ]
    await db.modules.insert_many(modules_data)
    
    # Create quiz
    quiz_id = str(uuid.uuid4())
    quiz = {
        "id": quiz_id,
        "course_id": course_id,
        "module_id": None,
        "title": "Python Basics Quiz",
        "total_questions": 10,
        "time_limit": 15,
        "xp_reward": 100,
        "questions": [
            {"id": str(uuid.uuid4()), "question_text": "What is the correct way to declare a variable in Python?", "type": "mcq", "options": ["var x = 5", "int x = 5", "x = 5", "let x = 5"], "correct_answer": "x = 5", "points": 10},
            {"id": str(uuid.uuid4()), "question_text": "Which data type is used to store text in Python?", "type": "mcq", "options": ["int", "str", "text", "char"], "correct_answer": "str", "points": 10},
            {"id": str(uuid.uuid4()), "question_text": "What is the output of: print(3 + 2 * 2)?", "type": "mcq", "options": ["10", "7", "8", "12"], "correct_answer": "7", "points": 10},
            {"id": str(uuid.uuid4()), "question_text": "Which keyword is used to define a function in Python?", "type": "mcq", "options": ["function", "def", "func", "define"], "correct_answer": "def", "points": 10},
            {"id": str(uuid.uuid4()), "question_text": "What does 'len()' function do?", "type": "mcq", "options": ["Returns length", "Returns type", "Returns value", "Returns index"], "correct_answer": "Returns length", "points": 10},
            {"id": str(uuid.uuid4()), "question_text": "Which symbol is used for comments in Python?", "type": "mcq", "options": ["//", "#", "/*", "--"], "correct_answer": "#", "points": 10},
            {"id": str(uuid.uuid4()), "question_text": "What is the correct syntax for a for loop?", "type": "mcq", "options": ["for i in range(5):", "for (i=0; i<5; i++)", "foreach i in range(5)", "loop i in range(5)"], "correct_answer": "for i in range(5):", "points": 10},
            {"id": str(uuid.uuid4()), "question_text": "Which collection type is ordered and changeable?", "type": "mcq", "options": ["tuple", "set", "list", "dict"], "correct_answer": "list", "points": 10},
            {"id": str(uuid.uuid4()), "question_text": "Write a Python function that returns the square of a number (def square(n): return n*n)", "type": "coding", "options": None, "correct_answer": "def square(n): return n*n", "points": 15},
            {"id": str(uuid.uuid4()), "question_text": "Write a Python code to print numbers from 1 to 5 (for i in range(1,6): print(i))", "type": "coding", "options": None, "correct_answer": "for i in range(1,6): print(i)", "points": 15}
        ]
    }
    await db.quizzes.insert_one(quiz)
    
    # Create other courses (inactive for now)
    other_courses = [
        {"id": str(uuid.uuid4()), "name": "C", "description": "Low-level programming with C", "category": "Programming", "total_modules": 0, "xp_reward": 0, "is_active": False},
        {"id": str(uuid.uuid4()), "name": "C++", "description": "Object-oriented programming with C++", "category": "Programming", "total_modules": 0, "xp_reward": 0, "is_active": False},
        {"id": str(uuid.uuid4()), "name": "CSS", "description": "Style your web pages", "category": "Web Development", "total_modules": 0, "xp_reward": 0, "is_active": False},
        {"id": str(uuid.uuid4()), "name": "Deep Learning", "description": "Neural networks and deep learning", "category": "AI/ML", "total_modules": 0, "xp_reward": 0, "is_active": False},
        {"id": str(uuid.uuid4()), "name": "HTML", "description": "Build web page structure", "category": "Web Development", "total_modules": 0, "xp_reward": 0, "is_active": False},
        {"id": str(uuid.uuid4()), "name": "Java", "description": "Enterprise-level programming", "category": "Programming", "total_modules": 0, "xp_reward": 0, "is_active": False},
        {"id": str(uuid.uuid4()), "name": "JavaScript", "description": "Make your web pages interactive", "category": "Web Development", "total_modules": 0, "xp_reward": 0, "is_active": False},
        {"id": str(uuid.uuid4()), "name": "Machine Learning", "description": "Build intelligent systems", "category": "AI/ML", "total_modules": 0, "xp_reward": 0, "is_active": False},
        {"id": str(uuid.uuid4()), "name": "Matplotlib", "description": "Data visualization in Python", "category": "Data Science", "total_modules": 0, "xp_reward": 0, "is_active": False},
        {"id": str(uuid.uuid4()), "name": "NumPy", "description": "Numerical computing in Python", "category": "Data Science", "total_modules": 0, "xp_reward": 0, "is_active": False},
        {"id": str(uuid.uuid4()), "name": "Pandas", "description": "Data analysis and manipulation", "category": "Data Science", "total_modules": 0, "xp_reward": 0, "is_active": False}
    ]
    await db.courses.insert_many(other_courses)
    
    logger.info("Sample data initialized successfully")