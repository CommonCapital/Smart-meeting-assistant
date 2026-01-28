'use client';
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Home() {
const [userName, setUserName] = useState("");
const router = useRouter();
const handleJoinMeeting = () => {
  const name = userName.trim() === "" ? "Guest" : userName.trim();
  const meetingId = process.env.NEXT_PUBLIC_CALL_ID!;
  router.push(`/meeting/${meetingId}?name=${encodeURIComponent(name)}`);
}
  return (
   <div className="flex items-center justify-center min-h-screen bg-linear-to-br from-gray-900 via-gray-800 to-gray-900 text-white">
        <div className="p-8 bg-gray-800/60 rounded-2xl border border-gray-700 w-80 shadow-w-2xl">
     <h2 className="text-xl font-semibold mb-4 text-center">Enter your name</h2>
     <input 
     placeholder="Your Name"
     className="px-4 py-3 w-full rounded-lg bg-gray-700/80 border border-gray-600 text-white"
     value={userName}
     onChange={(e) => setUserName(e.target.value)}
     />
   <button className="mt-5 w-full py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-medium" disabled={userName.trim() === ""} onClick={handleJoinMeeting}>
    Join Meeting
   </button>
        </div>
   </div>
  );
}
