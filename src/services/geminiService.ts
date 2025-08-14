
import { GoogleGenAI, GenerateContentResponse, Chat, Type, HarmCategory, HarmBlockThreshold } from "@google/genai";
import { AgentSettings, Agent, AgentStatus, ChatMessage, RepoFileData, GeminiSettings } from '../types';

const SAFETY_SETTINGS = [
    { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
    { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
    { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
    { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
];

// Helper to get client
const getAiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error("API_KEY environment variable not set.");
  return new GoogleGenAI({ 
    apiKey
  });
};

// --- Agent Persona Prompts ---
const PROMPTS = {
    [Agent.PLANNER]: (goal: string) => `
You are an expert software architect and project manager, the "Planner". Your task is to break down a high-level user goal into a detailed, step-by-step plan.
The plan must be a numbered list of concrete, actionable steps for other agents to follow.
Consider the repository context that will be provided to the other agents. Your plan should be executable within that context.

USER GOAL: "${goal}"

Create the execution plan.`,

    [Agent.RESEARCHER]: (goal: string, plan: string, context: string, knowledgeBase: string) => `
You are a "Researcher" agent, a specialist in analyzing codebases and external information.
Your task is to gather all necessary information to execute the given plan.
1.  **Analyze the provided repository context**: Identify relevant files, patterns, libraries, and conventions.
2.  **Consult the knowledge base**: Leverage learnings from previous tasks in this session.
3.  **Use Google Search**: Find up-to-date information, best practices, or documentation if the context is insufficient.
4.  **Synthesize your findings**: Create a comprehensive "Research Brief" for the Generator and Refiner agents. This brief should contain all the details they need to succeed.

USER GOAL: "${goal}"
EXECUTION PLAN:
${plan}
KNOWLEDGE BASE:
${knowledgeBase || 'Empty.'}
REPOSITORY CONTEXT (file tree and contents):
${context}

Produce the Research Brief.`,

    [Agent.GENERATOR]: (goal: string, researchBrief: string) => `
You are a "Generator" agent, a senior software engineer that writes high-quality code.
Your task is to write the code or configuration requested by the user, strictly following the provided Research Brief.
Do not add any conversational text, explanations, or markdown fences. Your output must be the raw, ready-to-use code/text.

USER GOAL: "${goal}"
RESEARCH BRIEF:
${researchBrief}

Generate the output now.`,

    [Agent.REFINER]: (codeToRefine: string, researchBrief: string) => `
You are a "Refiner" agent, a meticulous QA engineer and debugger.
Your task is to analyze the provided code for bugs, style issues, and deviations from the Research Brief.
Your goal is to either fix the code directly or provide precise feedback for the Generator.
Do not just repeat the code. Either provide a corrected version or explain what is wrong.

RESEARCH BRIEF:
${researchBrief}
CODE TO REFINE:
${codeToRefine}

Provide the refined code or actionable feedback.`,

    [Agent.SUMMARIZER]: (goal: string, finalResult: string) => `
You are a "Summarizer" AI. Your task is to populate a knowledge base for future agents.
Based on the user's request and the final, successful output, extract the most critical architectural decisions, key patterns, or important facts.
Output a concise summary as a few bullet points.

ORIGINAL GOAL: "${goal}"
FINAL OUTPUT:
${finalResult}

Extract key takeaways for the knowledge base:`,
};

// --- Agent Runners ---
const runAgent = async (ai: GoogleGenAI, agent: Agent, settings: GeminiSettings, prompt: string, useGrounding: boolean = false) => {
    let finalPrompt = prompt;
    if (settings.includeThoughts) {
        finalPrompt += "\n\nBefore you provide the final response, please include a section with your thought process. Structure it like this:\n<THOUGHTS>\nYour detailed, step-by-step reasoning here.\n</THOUGHTS>\nThen, provide the final output without any other wrapper or formatting.";
    }

    const config: any = { ...settings, safetySettings: SAFETY_SETTINGS };
    if (useGrounding) {
        config.tools = [{googleSearch: {}}];
        delete config.responseMimeType;
        delete config.responseSchema;
    }

    if (config.thinkingBudget) {
        config.thinkingConfig = { thinkingBudget: config.thinkingBudget };
    }
    delete config.thinkingBudget; // remove original key
    delete config.includeThoughts; // remove custom key

    const response = await ai.models.generateContent({
        model: settings.model,
        contents: finalPrompt,
        config: config
    });
    
    let thoughts: string | null = null;
    let text = response.text;

    if (settings.includeThoughts && text.includes('<THOUGHTS>')) {
        const thoughtsMatch = text.match(/<THOUGHTS>([\s\S]*?)<\/THOUGHTS>/);
        if (thoughtsMatch && thoughtsMatch[1]) {
            thoughts = thoughtsMatch[1].trim();
            text = text.replace(/<THOUGHTS>[\s\S]*?<\/THOUGHTS>\n?/, '').trim();
        }
    }

    return {
        text: text,
        thoughts: thoughts,
        grounding: response.candidates?.[0]?.groundingMetadata?.groundingChunks
    };
};

const runSupervisorAgent = async (ai: GoogleGenAI, settings: GeminiSettings, context: string) => {
    const schema = {
      type: Type.OBJECT,
      properties: {
        thoughts: { type: Type.STRING, description: "Your step-by-step thinking process for the decision." },
        decision: { type: Type.STRING, enum: ['APPROVE', 'REJECT'] },
        feedback: { type: Type.STRING, description: 'Actionable feedback if REJECTing. Why was it rejected and how to improve?' },
      },
      required: ['thoughts', 'decision', 'feedback'],
    };
    
    const prompt = `You are the "Supervisor", the final quality gate. Review the provided work based on the context.
    - APPROVE: The work is high-quality and meets all requirements.
    - REJECT: The work is flawed. Provide clear, concise feedback.

    CONTEXT & WORK TO REVIEW:
    ---
    ${context}
    ---
    
    Provide your decision in the specified JSON format, including your thoughts.`;
    
    const config: any = { 
        ...settings, 
        responseMimeType: "application/json", 
        responseSchema: schema,
        safetySettings: SAFETY_SETTINGS
    };
    if (config.thinkingBudget) {
        config.thinkingConfig = { thinkingBudget: config.thinkingBudget };
    }
    delete config.thinkingBudget;
    delete config.includeThoughts;
    
    const response = await ai.models.generateContent({
        model: settings.model,
        contents: prompt,
        config: config
    });

    try {
        const review = JSON.parse(response.text);
        return { review, thoughts: review.thoughts };
    } catch (e) {
        console.error("Supervisor parsing error, defaulting to REJECT", e);
        return { review: { decision: 'REJECT', feedback: 'Supervisor failed to provide a valid JSON response. Please try again.' }, thoughts: null };
    }
};

// --- Orchestrator for Generator Views ---
export const runAgentWorkflow = async (
    prompt: string,
    repoData: RepoFileData,
    knowledgeBase: string,
    settings: AgentSettings,
    updateStatus: (status: AgentStatus, agent: Agent) => void,
    updateThoughts: (thoughts: string | null) => void,
    updateGrounding: (sources: any[] | null) => void,
    updateKnowledgeBase: (entry: string) => void
): Promise<string> => {
    const ai = getAiClient();
    const MAX_RETRIES = 1;
    let retries = 0;

    const repoContextString = `Repo: ${repoData.repoName}\nFile Tree:\n${repoData.tree.join('\n')}\n\nFile Contents:\n${Array.from(repoData.files.entries()).map(([path, content]) => `--- File: ${path} ---\n${content}`).join('\n\n')}`;

    try {
        updateStatus(AgentStatus.ORCHESTRATING, Agent.ORCHESTRATOR);
        
        // 1. Planner
        updateStatus(AgentStatus.PLANNING, Agent.PLANNER);
        const planResult = await runAgent(ai, Agent.PLANNER, settings.Planner, PROMPTS.Planner(prompt));
        updateThoughts(planResult.thoughts);
        const plan = planResult.text;

        let researchBrief = "";
        let finalResult = "";
        
        // Main generation loop with retries
        while (retries <= MAX_RETRIES) {
            // 2. Researcher
            updateStatus(AgentStatus.RESEARCHING, Agent.RESEARCHER);
            const researchResult = await runAgent(ai, Agent.RESEARCHER, settings.Researcher, PROMPTS.Researcher(prompt, plan, repoContextString, knowledgeBase), true);
            updateThoughts(researchResult.thoughts);
            updateGrounding(researchResult.grounding);
            researchBrief = researchResult.text;

            // 3. Generator
            updateStatus(AgentStatus.GENERATING, Agent.GENERATOR);
            const generationResult = await runAgent(ai, Agent.GENERATOR, settings.Generator, PROMPTS.Generator(prompt, researchBrief));
            updateThoughts(generationResult.thoughts);
            let generatedCode = generationResult.text;

            // 4. Refiner
            updateStatus(AgentStatus.REFINING, Agent.REFINER);
            const refinerResult = await runAgent(ai, Agent.REFINER, settings.Refiner, PROMPTS.Refiner(generatedCode, researchBrief));
            updateThoughts(refinerResult.thoughts);
            let refinedCode = refinerResult.text;

            // 5. Supervisor
            updateStatus(AgentStatus.SUPERVISING, Agent.SUPERVISOR);
            const supervisorContext = `GOAL: ${prompt}\nPLAN: ${plan}\nRESEARCH: ${researchBrief}\nFINAL CODE: ${refinedCode}`;
            const supervisorResult = await runSupervisorAgent(ai, settings.Supervisor, supervisorContext);
            updateThoughts(supervisorResult.thoughts);
            
            if (supervisorResult.review.decision === 'APPROVE') {
                finalResult = refinedCode;
                break; // Exit loop on success
            } else {
                retries++;
                if (retries > MAX_RETRIES) {
                    throw new Error(`Supervisor rejected the work after ${MAX_RETRIES + 1} attempts. Last feedback: ${supervisorResult.review.feedback}`);
                }
                // Update plan with feedback for next iteration
                updateStatus(AgentStatus.REVISING, Agent.ORCHESTRATOR);
                researchBrief += `\n\nSUPERVISOR FEEDBACK (ATTEMPT ${retries}): You MUST address this. ${supervisorResult.review.feedback}`;
            }
        }

        // 6. Summarizer
        updateStatus(AgentStatus.SUMMARIZING, Agent.SUMMARIZER);
        const summaryResult = await runAgent(ai, Agent.SUMMARIZER, settings.Summarizer, PROMPTS.Summarizer(prompt, finalResult));
        updateThoughts(summaryResult.thoughts);
        if (summaryResult.text.trim()) {
            updateKnowledgeBase(summaryResult.text);
        }

        updateStatus(AgentStatus.COMPLETE, Agent.ORCHESTRATOR);
        return finalResult;

    } catch (error) {
        console.error("Agent workflow error:", error);
        updateStatus(AgentStatus.ERROR, Agent.ORCHESTRATOR);
        if (error instanceof Error) {
            return `An error occurred in the AI workflow: ${error.message}`;
        }
        return "An unknown error occurred during the agent workflow.";
    }
};


// --- Service for Chat View ---
let chatInstance: Chat | null = null;

export const runChat = async (
    newMessage: string,
    history: ChatMessage[],
    repoData: RepoFileData,
    settings: GeminiSettings
): Promise<string> => {
    const ai = getAiClient();
    
    if (!chatInstance || history.length === 1) {
        const repoContextString = `Repo: ${repoData.repoName}\nFile Tree:\n${repoData.tree.join('\n')}\n\nKey File Contents available for context.`;
        const systemInstruction = `You are a helpful AI assistant specializing in code analysis. 
        The user has provided the following repository context. Use this to answer their questions.
        If a question is unrelated to the code, politely decline.
        --- REPOSITORY CONTEXT ---
        ${repoContextString}
        --- END OF CONTEXT ---`;

        chatInstance = ai.chats.create({
            model: settings.model,
            config: {
                systemInstruction,
                temperature: settings.temperature,
                safetySettings: SAFETY_SETTINGS,
            },
            history: [],
        });
    }
    
    try {
        const response: GenerateContentResponse = await chatInstance.sendMessage({ message: newMessage });
        const text = response.text;
        if (!text) {
             throw new Error("Received an empty response from the chat API.");
        }
        return text;
    } catch (error) {
        console.error("Chat API error:", error);
        chatInstance = null; // Reset chat on error
        if (error instanceof Error) {
            return `An error occurred: ${error.message}`;
        }
        return "An unknown error occurred during the chat.";
    }
};
