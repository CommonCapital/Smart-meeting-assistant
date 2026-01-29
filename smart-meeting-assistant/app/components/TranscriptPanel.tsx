'use client'
import { useCall } from '@stream-io/video-react-sdk';
import { channel } from 'diagnostics_channel';
import React, { useEffect, useRef, useState } from 'react'
import { useChatContext } from 'stream-chat-react'

const TranscriptPanel = () => {
    const {client} = useChatContext();
    type Transcript = { text: string; speaker: string; timestamp: string; };
    const [transcripts, setTranscripts] = useState<Transcript[]>([])
    const transcriptEndRef = useRef<HTMLDivElement | null>(null)
    const call = useCall();
      useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcripts]);

    useEffect(() => {
        if (!call) {
            console.log("Call not ready");
            return;
        }
        const callId = process.env.NEXT_PUBLIC_CALL_ID!;
        const channel = client.channel("messaging", callId);
        channel.watch();
const handleClosedCaption = (event: any) => {
if (event.closed_caption) {
    console.log(event.closed_caption.text);
    const newTranscript = {
        text: event.closed_caption.text,
        speaker: event.closed_caption.user?.name || event.closed_caption.user?.id || "Unknown",
        timestamp: new Date(event.closed_caption.start_time).toLocaleTimeString(),
    };
setTranscripts((prev) => [...prev, newTranscript])

}
    };
call?.on("call.closed_caption", handleClosedCaption)

return () => {
    console.log("Cleaning up caption listeners");
    call?.off("call.closed_caption", handleClosedCaption);
    
}
    }, [call])
  return (
    <div className='h-full flex flex-col'>
        <div className='px-6 py-5 border-b border-gray-700 bg-linear-to-r from-gray-800 to-gray-750 flex items-center justify-between'>
            <div className='flex items-center gap-3'>
                <div >

            
             <h3 className='text-lg font-bold text-white'>Live Transcript</h3>
             <p className='text-xs text-gray-400 mt-0.5'>
                {transcripts.length}{" "}
                {transcripts.length === 1 ? "message":"messages"}
             </p>
        </div>
       
    </div>
     <div className='flex items-center gap-2'>
<div className='w-2 h-2 bg-green-500 rounded-full animate-pulse'/>
<span className='text-xs text-green-500 font-medium'>Live</span>
        </div>


    </div>
    <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3 bg-gray-850 custom-scrollbar">
        {transcripts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <div className="relative mb-6">
              <div className="w-20 h-20 bg-gray-700 rounded-full flex items-center justify-center">
                <svg
                  className="w-10 h-10 text-gray-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                  />
                </svg>
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                <svg
                  className="w-4 h-4 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />  </svg>
              </div>
            </div>
            <p className="text-gray-300 text-lg font-semibold mb-2">
              Waiting for transcripts...
            </p>
            <p className="text-gray-500 text-sm max-w-xs">
              Start speaking to see live transcription appear here.
            </p>
          </div>
        ) : (
          <>
            {transcripts.map((transcript, idx) => (
              <div
                key={idx}
                className="group bg-gradient-to-br from-gray-700 to-gray-750 rounded-xl p-4 shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-600 hover:border-blue-500/50 transform hover:-translate-y-0.5"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-bold text-sm shadow-lg ring-2 ring-blue-500/20">
                      {transcript.speaker.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <span className="font-semibold text-blue-400 text-sm">
                        {transcript.speaker}
                      </span>
                      <p className="text-xs text-gray-400 font-mono mt-0.5">
                        {transcript.timestamp}
                      </p>
                    </div>
                  </div>
                </div>
                <p className="text-gray-100 leading-relaxed text-sm pl-13">  {transcript.text}
                </p>
              </div>
            ))}
            <div ref={transcriptEndRef} />
          </>
        )}
      </div>
    </div>
  )
}

export default TranscriptPanel