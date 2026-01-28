import asyncio 
import os
import logging
from uuid import uuid4
from dotenv import load_dotenv
from vision_agents.core import agents
from vision_agents.plugins import getstream, gemini
from vision_agents.core.edge.types import User
from vision_agents.core.events import (
    CallSessionParticipantJoinedEvent, 
    CallSessionParticipantLeftEvent, 
    CallSessionStartedEvent, 
    CallSessionEndedEvent, 
    PluginBaseEvent
)
from vision_agents.core.llm.events import (
    RealtimeUserSpeechTranscriptionEvent, 
    LLMResponseChunkEvent
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

load_dotenv()

meeting_data = {
    "transcript": [],
    "is_active": False,
}

async def start_agent(call_id: str):
    """
    Start the meeting assistant agent
    Args:
        call_id: The meeting ID (must match frontend)
    """
    logger.info("Start meeting assistant...")
    logger.info(f"Call ID: {call_id}")
    
    agent = agents.Agent(
        edge=getstream.Edge(),
        agent_user=User(
            id=str(uuid4()),
            name="HR AI",
        ),
        instructions="You are an HRAI--AI-powered HR who's task is to evaluate candidates' expertise and background in order to recruit Backend Developer",
        llm=gemini.Realtime(),
    )
    
    meeting_data['agent'] = agent
    meeting_data['call_id'] = call_id
    
    # ✅ Event handler - just logs when session starts
    @agent.events.subscribe
    async def handle_session_started(event: CallSessionStartedEvent):
        logger.info("Call Started")
        meeting_data["is_active"] = True
        logger.info("Meeting started")
    
    # ✅ MOVED OUTSIDE: Actually join the call HERE
    await agent.create_user()
    call = agent.edge.client.video.call("default", call_id)
    logger.info("Joining call...")
    
    async with agent.join(call):  # ✅ Use 'async with', not 'with await'
        logger.info("Joined call successfully")
        # ✅ Keep the agent alive - wait for finish or interruption
        await agent.finish()
    
    logger.info("Agent finished")

def print_meeting_summary():
    """
    Print the meeting summary
    """
    logger.info("Meeting Summary:")
    full_transcript = " ".join(meeting_data["transcript"])
    logger.info(full_transcript)

if __name__ == "__main__":
    call_id = os.getenv("CALL_ID", "smart-meeting-assistant")  # ✅ Use your call ID
    try:
        asyncio.run(start_agent(call_id))
    except KeyboardInterrupt:
        logger.info("Meeting Assistant stopped by user")
    finally:
        if meeting_data['transcript']:
            print_meeting_summary()