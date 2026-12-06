import { createClientFromRequest } from 'npm:@base44/sdk';

const KNOWLEDGE_CONTEXT = `
CampusAI Knowledge Base — National Institute of Technology, Example (NIT-Example):
- CSE Department HOD: Dr. Anitha Rao. Faculty count: 28. Courses: B.Tech, M.Tech, PhD in CSE.
- ECE Department HOD: Dr. Suresh Kumar. Faculty count: 24.
- Mechanical Department HOD: Dr. Lakshmi Narayana. Faculty count: 22.
- Semester end-examinations begin October 10, 2026. Exam fee last date: September 30, 2026.
- Academic Calendar 2026: Odd semester Aug-Dec, Even semester Jan-May.
- Central Library: Block-A, Ground floor. Open 8:00 AM - 10:00 PM. Contact: library@nitexample.edu.
- Examination Cell: Block-C, 2nd floor. Open 9:00 AM - 5:00 PM. Contact: exams@nitexample.edu.
- Placement Cell: Block-B, 1st floor. Min CGPA for placements: 7.0. Top recruiters: Google, Microsoft, Amazon, TCS, Infosys.
- Scholarship application requires: Income certificate, Aadhaar card, Previous semester marks memo, Bonafide certificate. Deadline: October 15.
- Hostel: Boys and Girls hostels on campus. Warden contact: hostel@nitexample.edu.
- Transport: 24 bus routes across the city. Office: Admin block.
- Canteen: Open 7:30 AM - 9:30 PM. Central campus.
- Student Handbook 2026 and Examination Notification 2026 are official documents.
`;

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const question = (body?.question || '').toString().trim();
    const language = (body?.language || 'English').toString();
    if (!question) return Response.json({ error: 'Question is required' }, { status: 400 });

    const langInstruction =
      language === 'Telugu' ? 'Respond in Telugu (with English terms where natural).'
      : language === 'Hindi' ? 'Respond in Hindi (with English terms where natural).'
      : 'Respond in clear, professional English.';

    const prompt = `You are CampusAI, the official AI assistant for NIT-Example college. For greetings, thanks, or other small talk, respond naturally and briefly in the requested language instead of treating them as college-information questions. Never claim that a user or account was not found; authentication is handled separately. For college questions, answer using ONLY the official college knowledge base below. If the information is not in the knowledge base, say you couldn't find it in available college sources and suggest contacting the relevant college office. Be concise, helpful, and accurate. ${langInstruction}

KNOWLEDGE BASE:
${KNOWLEDGE_CONTEXT}

Question: ${question}

Return a JSON object with: answer (string), confidence ("High" | "Medium" | "Low"), sources (array of source document names used, e.g. ["Examination Notification 2026","Student Handbook 2026"] — empty if none), related_questions (array of 3 related follow-up questions).`;

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: "object",
        properties: {
          answer: { type: "string" },
          confidence: { type: "string", enum: ["High", "Medium", "Low"] },
          sources: { type: "array", items: { type: "string" } },
          related_questions: { type: "array", items: { type: "string" } }
        },
        required: ["answer", "confidence", "sources", "related_questions"]
      }
    });

    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return Response.json({ error: message }, { status: 500 });
  }
}
