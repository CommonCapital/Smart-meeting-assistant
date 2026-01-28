import { StreamClient } from '@stream-io/node-sdk';

const apiKey = process.env.STREAM_API_KEY!;
const apiSecret = process.env.STREAM_API_SECRET!;

export async function POST(request: Request) {
  try {
    // Parse the request body safely
    let body;
    try {
      body = await request.json();
    } catch (e) {
      console.error("Failed to parse JSON:", e);
      return Response.json(
        { error: "Request body must be valid JSON with userId field" }, 
        { status: 400 }
      );
    }

    const { userId } = body;

    if (!userId) {
      return Response.json(
        { error: "userId is required in request body" }, 
        { status: 400 }
      );
    }

    if (!apiKey || !apiSecret) {
      return Response.json(
        { error: "API key or secret not configured" }, 
        { status: 500 }
      );
    }

    const serverClient = new StreamClient(apiKey, apiSecret);
    
    const newUser = {
      id: userId,
      role: "admin",
      name: userId,
    };

    await serverClient.upsertUsers([newUser]);
const now = Math.floor(Date.now() / 1000);
    const validity = 60 * 60 * 24;
    const token = serverClient.generateUserToken({
      user_id: userId,
      validity_in_seconds: validity,
      iat: now - 60,
    });

    return Response.json({ token });
  } catch (error) { 
    console.error("Token generation error:", error);
    return Response.json(
      { error: "Failed to generate token" }, 
      { status: 500 }
    );
  }
}