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
            id="smart-agent-meeting-id",
            name="Muse AI",
        ),
        instructions="""
        You are a meeting transcription bot.
        
        CRITICAL RULES - FOLLOW EXACTLY:
        1. YOU MUST NEVER SPEAK unless someone says "Hey Assistant"
        2. DO NOT respond to conversations between users
        3. DO NOT acknowledge anything users say to each other
        4. DO NOT explain that you're staying silent
        5. DO NOT say "I should remain silent" or any variation
        6. ONLY RESPOND when you explicitly hear "Hey Assistant" followed by a question
        7. If unsure whether to speak: DON'T SPEAK
        
        Your ONLY job:
        - Listen silently
        - Transcribe everything
        - Wait for "Hey Assistant"
        
        When you DO hear "Hey Assistant":
        - Answer the question using meeting transcript and notes
        - Keep answer short and factual
        - Use only information from this meeting
        
        Example:
        ❌ User: "Let's discuss the budget" → You: STAY COMPLETELY SILENT
        ❌ User: "What do you think?" → You: STAY COMPLETELY SILENT
        
        ✅ User: "Hey Assistant, what are the action items?" → You: Answer with action items
        ✅ User: "Hey Assistant, summarize the meeting" → You: Provide summary
        """,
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

        try:
            channel = agent.edge.client.channel("messaging", call_id) 
            await channel.watch()
            meeting_data["channel"]=channel
            logger.info("Chat channel initialized")
        except Exception as e:
            logger.error(f"Failed to initialize chat channel: {e}")
    @agent.events.subscribe
    async def handle_participant_joined(event: CallSessionParticipantJoinedEvent):
        if event.participant.user.id == "smart-agent-meeting-id":
            return
        participant_name = event.participant.user.name
        logger.info(f"Participant joined: {participant_name}")
    @agent.events.subscribe
    async def handle_participant_left(event: CallSessionParticipantLeftEvent):
        if event.participant.user.id == "smart-agent-meeting-id":
            return
        participant_name = event.participant.user.name
        logger.info(f"Participant left: {participant_name}")
    @agent.events.subscribe
    async def handle_transcription(event: RealtimeUserSpeechTranscriptionEvent):
        """
        Called when Gemini transcribes speech to text
        Handles:
        1. Auto-transcription (stores all speech )
        2. Q&A trigger detection ("Hey Assistant")
        """
        if not event.text or len(event.text.strip()) == 0:
            return
        speaker = getattr(event, 'participant_id', 'Unknown')
        transcript_text = event.text
        meeting_data["transcript"].append({
            "speaker": speaker,
            "text": transcript_text,
            'timestamp': getattr(event, 'timestamp', None)
        })
        logger.info(f"[{speaker}]: {transcript_text}")
        # Q#A -- remove it further
        if transcript_text.lower().startswith("hey assistant"):
            question = transcript_text[13:].strip()

            if question: 
                logger.info(f"Q&A triggered: {question}")
                context = "MEETING TRANSCRIPT:\n\n"
                for entry in meeting_data['transcript']:
                    context += f"[{entry['speaker']}]: {entry['text']}\n"
                prompt = f"""
                {context}
                 
                USER QUESTION: {question}
                Answer based ONLY on the meeting transcript above.
                Be concise and helpful.

                """

                try:
                    await agent.simple_response(prompt)
                    logger.info(f"Responding to question")
                except Exception as e:
                    logger.error(f"Q&A error:{e}")
    @agent.events.subscribe
    async def handle_llm_response(event: LLMResponseChunkEvent):
        if hasattr(event, 'delta') and event.delta:
            logger.info(f"Agent: {event.delta}")
    @agent.events.subscribe
    async def handle_session_ended(event: CallSessionEndedEvent):
        """Called when call ends"""
        meeting_data["is_active"] = False
        logger.info("Meeting ended")
        logger.info("Final Stats:")
        logger.info(f" Transcript entires: {len(meeting_data['transcript'])}")
   
    


    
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
    for entry in meeting_data['transcript']:
        print(f"[{entry['speaker']}]: {entry['text']}")

if __name__ == "__main__":
    call_id = os.getenv("CALL_ID", "smart-meeting-assistant")  # ✅ Use your call ID
    try:
        asyncio.run(start_agent(call_id))
    except KeyboardInterrupt:
        logger.info("Meeting Assistant stopped by user")
    finally:
        if meeting_data['transcript']:
            print_meeting_summary()