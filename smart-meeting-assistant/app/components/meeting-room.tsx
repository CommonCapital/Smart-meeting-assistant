'use client'
import { Call, CallControls, SpeakerLayout, StreamCall, useStreamVideoClient } from '@stream-io/video-react-sdk'
import React, { useEffect, useRef, useState } from 'react'
import "@stream-io/video-react-sdk/dist/css/styles.css";
import TranscriptPanel from './TranscriptPanel';
const MeetingRoom = ({callId, onLeave, userId}: any) => {
    const client = useStreamVideoClient();
const [call, setCall] = useState<Call | null>(null);
const [error, setError] = useState<string | null>(null);
const joinedRef = useRef(false);
const leavingRef = useRef(false);
const callType = 'default';
useEffect(() => {
 if (!client || joinedRef.current) return;
 joinedRef.current = true;
 const init = async () => {
    try {
        const myCall = client.call(callType, callId);
        await myCall.getOrCreate({
            data: {
                created_by_id: userId,
                members: [{user_id: userId, role: "call_member"}],
            },
        });

        await myCall.join();
        await myCall.startClosedCaptions({language: "auto"});
        myCall.on("call.session_ended", () => {
            console.log("Call ended");
            onLeave?.();
        });
        setCall(myCall);


    } catch (error) {
        console.error(error);
         setError(error instanceof Error ? error.message : "An unknown error occurred");
       
    }
 };
 init();
 return () => {
    if (call && !leavingRef.current) {
        leavingRef.current = true;
         call.stopClosedCaptions().catch(() => {});
         call.leave().catch(() => {});
    }
 }
}, [client, callId, userId])
if (error) {
    return (
        <div className='flex items-center justify-center min-h-screen text-white'>

            Error: {error}

        </div>
    )
}
if (!call) {
    return (
        <div className='flex items-center justify-center min-h-screen text-white'>
            <div className='animate-spin h-16 w-16 border-t-4 border-blue-500 rounded-full'/>
            <p className='mt-4 text-lg'>Loading Meeting...</p>
        </div>
    )
}
const handleLeaveClick = async () => {
if (leavingRef.current) {
    onLeave?.();
    return;
}
leavingRef.current = true;
try {
    if (call) {
        await call.stopClosedCaptions().catch(() => {});
        await call.leave().catch(() => {});

    }
} catch (error) {
    console.error("Error leaving call:", error);
} finally {
    onLeave?.();
}
}
  return (
    <StreamCall call={call}>
<div className='min-h-screen bg-linear-to-br from-gray-900 via-gray-800 to-gray-900 text-white container mx-auto px-4 py-6'>
<div className='grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-6 h-screen'>
    <div className='flex flex-col gap-4'>
        <div className='flex-1 rounded-xl bg-gray-800 border border-gray-700 overflow-hidden shadow-2xl'>
<SpeakerLayout/>
        </div>
        <div className='flex justify-center pb-4 bg-gray-800 rounded-full px-8 py-4 border border-gray-700 shadow-xl w-fit mx-auto'>
<CallControls onLeave={handleLeaveClick}/>
        </div>
       
    </div>
    <div className='bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden shadow-2xl'>
        <TranscriptPanel />
    </div>
</div>
</div>
    </StreamCall>
  )
}

export default MeetingRoom