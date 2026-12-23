# All Things AI 2026: Moving from curiosity to clarity

**All Things AI Conference**
Durham, NC | March 23-24, 2026
[Full Session List](https://allthingsai.org/sessions)

**15 min read**

---

I go to conferences like this to see how teams actually use AI, as opposed to how it's discussed online. I also wanted a clearer sense of what AI can realistically do for teams building products and workflows.

The two days were about what's working in production and what's still hard. These are the sessions I'm still thinking about.

---

## AI champions and the human side of change

### The Six Sigma parallel

Boz Vitanova's Day 2 talk, **Building AI Champions: How Executive Fluency and Ground-Level Expertise Create Lasting AI Capability**, drew a comparison I hadn't considered before. It argued that AI adoption, like Six Sigma in manufacturing, is more a skills problem than a technology problem.

The solution then was champions: people within teams who could drive quality transformation from the inside. The same approach applies now to AI adoption.

**What makes a good AI champion?**

**Abilities:**
- Break any task into steps
- Describe what "good output" looks like for their work

**Behaviors:**
- Create informal workarounds nobody else knows about
- Instinctively anticipate what could go wrong
- Serve as the go-to person when teammates are stuck

That description sounded familiar: it fits the teammates who already build the workarounds and get asked when someone is stuck. I just hadn't been calling them AI champions yet.

The talk's advice was simple: find something you do every week that's annoying, and automate it with AI. Start small, and scale once it proves its value.

---

## The shift from code-first to agent-first

### What is an AI agent?

The working definition at the conference: AI agents are software that reasons and acts. They combine three capabilities:
- **Reasoning:** understanding context and making decisions
- **Tool use:** interacting with systems and APIs
- **Memory:** keeping state across interactions

**The old way:** Start from scratch, write every line of code.

**The new way:** Start from a generated draft, guide AI agents through natural language.

Several sessions referenced "vibe coding": describing what you want and letting AI build it. A side session on "what it actually means to be an AI agent" kept this practical: agents change how developers work.

For me, that points to a change in how I think about tooling and workflow automation. Instead of building everything from scratch, I want to design for agent-first interactions.

---

## Production AI and infrastructure

### Owning the inference layer (Taylor Smith)

This was one of the sessions that stuck with me most. Taylor Smith, Developer Advocate at Red Hat, explored when and how to run your own models versus using managed APIs.

Her framework, "Yet Another Car Analogy" (YACA™), broke it down like this:

| Approach | Description | When to Use |
|----------|-------------|-------------|
| **Taxi (API)** | Shared managed services like GPT, Claude, Gemini | Experimentation phase, low/unpredictable traffic, speed over optimization |
| **Lease/Rent** | Dedicated capacity via SageMaker, Vertex AI, Azure AI Foundry | Need high reliability, ready to scale but not fully committed to hardware |
| **Own (Self-Hosted)** | Private, air-gapped or cloud infrastructure you control | Sustained high throughput, token bills are a cost center, critical latency/privacy requirements |

Her summary: **"It's about understanding when your architecture needs to evolve."**

In her framing, owning inference comes later, once your AI architecture matures. Two factors have made self-hosting viable in 2026:
1. **Model explosion:** High-performing open-source models (Llama 4, Mistral, Granite 3, DeepSeek-R1, Qwen 3)
2. **Infrastructure maturity:** Frameworks like vLLM now support distributed inference with high GPU utilization across NVIDIA, AMD Instinct and Google TPUs

That framing helps whenever you're choosing a tooling strategy: renting capacity is fine until your architecture matures enough to own it.

---

## Production challenges: security, control and governance

### The context economy: getting more bang for your token (Craig McLuckie, Stacklok)

Craig McLuckie, CEO of Stacklok and co-creator of Kubernetes, gave a talk about the risks of production AI. He drew a distinction between traditional engineering and agentic work:

**Hard code vs. soft code:**
- **Hard code:** Traditional, deterministic code that's versioned, linted, tested, gated and observed. Engineers are accountable for its behavior.
- **Soft code:** The dynamic byproduct of agentic work. Engineers are now equally accountable for these systems, even though the boundary between hard and soft is undefined and ungoverned.

His warning: without constraints, agentic systems are risky once they touch real systems.

**What he proposed:**
- **Minimal permissions:** agents run with the least access they need
- **Formalized interactions:** connections between soft agents and hard systems must be transparent and "reconcilable"
- **Formal protocols:** MCP (Model Context Protocol) as a bridge, with cloud-native building blocks:
  - Kubernetes as the control plane
  - SPIFFE for flexible identity
  - Micro-VMs for strong runtime isolation
  - ToolHive to make MCP a "first-class Kubernetes concept"

If you're going to enable AI-powered tools, decide the governance boundaries at the start.

---

### ToolHive: the multi-MCP problem

Dan Barr from Stacklok presented **ToolHive**, which addresses what happens when MCP scales across an organization:

**The challenges:**
- **Configuration sprawl:** Many-to-many relationships between developers and servers lead to duplicated, drifting configs
- **Tool overload:** Flooding agent context windows with hundreds of tool definitions degrades model performance
- **Orchestration inefficiency:** Unnecessary round trips between the LLM and servers, and no parallel execution

**ToolHive's layered solutions:**

1. **vMCP (Virtual MCP) Gateway:** Centralized access, enterprise security (AuthN/AuthZ) and conflict resolution when multiple servers offer similar tools

2. **MCP Optimizer:** Just-in-time discovery using `find_tool` and `call_tool` primitives
   - 60 to 85% fewer tokens
   - Improved accuracy (e.g., Gemini Flash: 83.2% → 92.4%)

3. **Composite Tools:** Shift orchestration from probabilistic LLM loops to deterministic workflows with parallel execution, declarative config and approval gates

**Adoption strategy:**
1. Start with Gateway (solve config/credential complexity)
2. Add Optimizer when using more than 5 servers or 20 tools
3. Implement Composite Tools for multi-step, cross-system tasks

---

## Practical frameworks that stuck with me

### Write, Think, Flow (Chisa Pennix-Brown)

Chisa Pennix-Brown's session, **WTF AI**, offered a framework I use for working with AI day to day.

Her starting point: **"Most people don't have an AI problem... They have a clarity problem."**

Vague inputs lead to:
- Blurry results
- Wasted time (constant regeneration)
- Wrong tool use (treating AI like Google instead of a collaborator)

**WRITE with clarity:**
- **Context:** Set the scene
- **Task:** State the exact need
- **Format:** Describe output appearance
- **Tone:** Specify how it should sound

**THINK with intention:**
- Treat AI as a collaborator instead of a magic box
- Use "Power Questions":
  - "What am I missing?"
  - "Make this stronger for my audience"
  - "Give me 3 alternative approaches"
  - "What would you change and why?"

**FLOW with results:**
- Turn AI into a system by stacking tasks: idea → refine → draft → publish
- Don't rely on one-off prompts; create repeatable workflows

Her closing line: "The more context you give, the more expert you sound and the smarter AI responds."

I'm already applying this to everyday work:
- Writing clearer process and recommendation docs
- Synthesizing research and stakeholder input
- Drafting training materials and enablement resources
- Asking better questions before asking for better output

---

## Designing AI with people first (Brian Moynihan, Duke University)

Brian Moynihan's talk, **"Designing an AI & Automation Portfolio That Puts People First,"** treated AI as an organizational design question as much as a tooling one.

**The SHOT framework:**
- **Strategy (S):** Why does this organization exist?
- **Humans (H):** Are people aligned and engaged? (The hardest layer: trust, fear of job impact, alignment, adaptability)
- **Operations (O):** How does work happen within and across teams?
- **Tactics (T):** How can we personally empower every employee?

**Orchestra vs. jazz:**
- Traditional IT work = **Orchestra** (planned, sequential, stable)
- AI work = **Jazz** (iterative, adaptive, continuous feedback within small, high-context teams)

He also walked through a Duke transformation example: moving from static reports, slow updates and specialist-driven access to financial data toward interactive exploration, faster iteration and strategic analysis available to broader teams. His focus was on how the work itself changed.

**The time-scale problem:**
- AI outputs: change in minutes
- Workflows: evolve over weeks/months
- Systems: change over months/years
- Infrastructure: takes years to overhaul

His argument was that success depends on starting with real work, staying close to the people impacted and building forward even when the road ahead is "shrouded in fog."

That lands for me. People and process still move slower than models, and that is usually where tooling succeeds or fails.

---

## Building safer AI software: typed Python + LLMs

One of the most technically interesting sessions was **Typed Python + LLMs: Building Safer, More Accurate AI-Driven Software**, from Abby Mitchell (Meta).

Her case was that as LLMs write more code, Python's dynamic typing becomes a liability. Ambiguous code is hard for both humans and AI to reason about.

### The problem: ambiguity in dynamic Python

Consider this common pattern:

```python
# Without types - ambiguous to both humans and LLMs
def process_data(data):
    result = []
    for item in data:
        result.append(item.value * 2)
    return result
```

Questions that both developers and AI face:
- What type is `data`? A list? A dict? A custom object?
- What does `item` contain? What is `value`?
- What type does this function return?
- Is `value` a number, string or something else?

When an LLM tries to modify or extend this code, it has to guess. Those guesses lead to bugs.

### The fix: typed Python

```python
# With types
from dataclasses import dataclass

@dataclass
class DataPoint:
    value: float
    timestamp: str

def process_data(data: list[DataPoint]) -> list[float]:
    result: list[float] = []
    for item in data:
        result.append(item.value * 2)
    return result
```

Now both humans and LLMs know:
- `data` is a list of `DataPoint` objects
- Each `DataPoint` has a `float` value and a `str` timestamp
- The function returns a list of floats
- A type checker such as Mypy or Pyrefly flags wrong types before the code runs

### What this changes for AI-assisted development

**1. Less guessing for LLMs:**
Explicit type annotations state the intent, so generated code and reviews have less to infer. When you ask an AI to "add error handling," it can see which types it is dealing with.

**2. Safer automated refactoring:**
With types in place, an LLM's changes are easier to check. If you ask AI to "optimize this function," a type checker can tell you whether the new version still matches the declared types.

**3. Feedback loops:**
LLMs can use type errors and static analysis to fix their own output:

```python
# LLM generates this code (wrong return type):
def calculate_total(items: list[DataPoint]) -> str:
    return sum(item.value for item in items)

# Type checker catches the error:
# Error: Incompatible return value type
#        (got "float", expected "str")

# LLM self-corrects:
def calculate_total(items: list[DataPoint]) -> float:
    return sum(item.value for item in items)
```

### Concepts for AI-safe code

**Data classes:** named fields with types. Validation still has to be written by hand, as in `__post_init__` below.

```python
from dataclasses import dataclass
from typing import Optional

@dataclass
class UserProfile:
    user_id: int
    email: str
    name: Optional[str] = None  # Clearly marks optional fields

    def __post_init__(self):
        if not self.email or '@' not in self.email:
            raise ValueError("Invalid email format")
```

**Error structures:** explicit error handling using Result types

```python
from typing import Union, Generic, TypeVar
from dataclasses import dataclass

T = TypeVar('T')
E = TypeVar('E')

@dataclass
class Ok(Generic[T]):
    value: T

@dataclass
class Err(Generic[E]):
    error: E

Result = Union[Ok[T], Err[E]]

def fetch_user(user_id: int) -> Result[UserProfile, str]:
    # The type system knows this returns either
    # Ok with a UserProfile or Err with a str
    if user_id < 0:
        return Err("Invalid user ID")
    return Ok(
        UserProfile(user_id=user_id, email="user@example.com")
    )
```

**Type checkers:** tools that check values against declared types without running the code:
- **Mypy:** the original Python type checker
- **Pyright:** Microsoft's type checker
- **Pyrefly:** Meta's type checker

**Language servers:** background services that power editor features by reading your code and exposing what they find over the Language Server Protocol (LSP)

### Pyrefly

[Pyrefly](https://github.com/pyrefly-org/pyrefly) also runs as a language server, so editors and AI assistants see the same type errors.

### What it means for teams using AI assistants

Mitchell's argument was that type hints give an AI assistant less to guess about, and a type checker catches some of its mistakes before you run the code.

### Installation and usage

```bash
# Install Pyrefly
pip install pyrefly

# Run type checking
pyrefly check myproject/

# Use as a language server for your IDE
pyrefly lsp
```

### My takeaway

If AI is writing part of your Python, add type hints. They let a tool check what the code says it does, and you can rerun that check every time the AI changes something.

---

## From prototype to production: AWS AgentCore

The AWS sessions on **Amazon Bedrock AgentCore** showed what AWS's production agent stack looks like in 2026:

**Core capabilities:**
- **AgentCore Memory:** Manages short-term (chat history, session state) and long-term memory (semantic history, user preferences, episodic summaries)
- **AgentCore Gateway:** Uses Model Context Protocol (MCP) to let agents discover and invoke tools across RESTful services and Lambda functions
- **AgentCore Code Interpreter:** Secure sessions with file system and shell for code execution
- **AgentCore Browser:** Computer tool calls that translate queries into headless browser commands (e.g., "Buy shoes on Amazon"), and verify execution with screenshots

Development uses the **Strands Agents SDK**, an open-source tool for building agents in a few lines of Python:

```python
from strands import Agent
agent = Agent()
response = agent("What is the capital of France?")
```

**The agentic loop:**
1. Receive input (your prompt goes in)
2. Model reasons (LLM plans the next action)
3. Tool call (Agent decides to use a tool)
4. Execute (Tool runs, returns results)
5. Reflect (Model decides: done or loop?)
6. Respond (Final answer returned)

Their line: **"Agents don't ship themselves."** Getting from a prompt to something a company can run at scale still takes tested engineering.

**Tools worth exploring:**
- **Firecracker:** isolation and security
- **AgentCore Gateway:** Security and control layer for agents

They also recommended running evaluations throughout development instead of only at the end, so results feed back into the work.

---

## Open source meets AI: patents and cross-licensing (Keith Bergelt, OIN)

Keith Bergelt, CEO of the Open Invention Network (OIN), presented **OIN 2.0** (launched January 27, 2026), which changes how OIN's open-source patent protection is funded and what it covers.

**What changed:**
- **Shared Responsibility model:** Annual participation fee based on organizational revenue (replacing 20 years of founder subsidies)
- **Linux System Table 13:** Added 650+ new packages, including Kubernetes, automotive systems and Python
- **AI in Table 14:** Formally included AI. Nominations opened January 1, 2026, and closed March 31, 2026

**Future initiatives (as presented in March 2026):**
1. **SAIL (AI Patent Consortium Cross-License):** Meta-led, Q2 2026 launch, focused on AI foundation models
2. **Open Hardware Patent Risk Mitigation Working Group:** Google, Meta and Alibaba effort to protect RISC-V and open hardware (early-to-mid 2027 launch)

Useful context if you work around open-source AI: the patent and cross-license picture is changing, and AI is now explicitly in scope for OIN.

---

## Infrastructure: physical and security limits

Briana Faulk (Dell Technologies) gave a Day 1 talk, **Next-Level AI: How Infrastructure Engineers Unlock True Enterprise Value**, on physical constraints that rarely come up in AI conversations:

**Network bottlenecks:**
- Fiber and copper physical limits
- Rural areas capped by legacy copper/coax with signal decay
- Global fiber shortage: AI data center construction pushed lead times for high-density ribbon fiber to 60+ weeks

**Post-Quantum Cryptography (PQC) impact:**
- Heavy computational overhead
- Larger packet sizes
- Risk of "choking" high-speed networking fabrics and slowing AI workloads

**Her conclusion:** engineers have to secure the whole stack, including tuning physical network devices to handle PQC loads without slowing applications down.

---

## What I'm taking forward

My read after two days: AI in 2026 is past the experimental stage but not solved. Most of the open problems are organizational: fitting AI into workflows and helping people use it well.

Beyond the points at the top of this page, two more I'm carrying into my own work:

1. **Agent-first thinking changes tooling strategy.** Instead of building everything from scratch, design systems that agents can work with. That affects how you build workflow automation and self-service tooling.

2. **A lot of the momentum is in open source.** Taylor Smith's talk on owning the inference layer and Keith Bergelt's patent overview both pointed to open source as a practical option, from open models to patent cross-licensing.

---

## Resources and tools mentioned

**Tools:**
- [Pyrefly](https://github.com/pyrefly-org/pyrefly): Meta's type checker for Python
- Firecracker: isolation and security for production AI
- AgentCore Gateway: AWS security and control layer for agents
- ToolHive: enterprise MCP platform from Stacklok
- Strands Agents SDK: open-source SDK from AWS for building agents
- vLLM: distributed inference framework

**Frameworks:**
- Model Context Protocol (MCP): standard for agent-tool communication
- SPIFFE: identity framework for cloud-native systems
- SHOT framework (Strategy, Humans, Operations, Tactics): organizational AI readiness

**Concepts:**
- AI champions, compared to Six Sigma (Boz Vitanova)
- Write, Think, Flow (Chisa Pennix-Brown)
- Hard code vs. soft code (Craig McLuckie)
- YACA™ (Yet Another Car Analogy): Taylor Smith's framing for inference deployment decisions

**Session presentations:**
- [Building AI Champions: How Executive Fluency and Ground-Level Expertise Create Lasting AI Capability](https://allthingsai.org/sessions/building-ai-champions-executive-fluency), Boz Vitanova (Vitanova Consulting)
- [WTF AI](https://allthingsai.org/sessions/wtf-ai), Chisa Pennix-Brown
- [Owning the Inference Layer: When and How to Run Your Own Models](https://allthingsai.org/sessions/owning-inference-layer-deep-thoughts), Taylor Smith (Red Hat)
- [The Context Economy: Getting More Bang for Your Token](https://allthingsai.org/sessions/context-economy-more-bang-for-token), Craig McLuckie (Stacklok)
- [Building Multi-MCP Workflows with a Virtual MCP Server](https://allthingsai.org/sessions/building-multi-mcp-workflows-virtual-server), Dan Barr (Stacklok)
- [Designing an AI & Automation Portfolio That Puts People First](https://allthingsai.org/sessions/designing-ai-automation-portfolio-people-first), Brian Moynihan (Duke)
- [Typed Python + LLMs: Building Safer, More Accurate AI-Driven Software](https://allthingsai.org/sessions/typed-python-llms-safer-ai-software), Abby Mitchell (Meta)
- [Open Source Meets AI: Navigating Increased Patent Litigation Vulnerabilities](https://allthingsai.org/sessions/open-source-meets-ai-patent-litigation), Keith Bergelt (OIN)
- [All Things AI Sessions](https://allthingsai.org/sessions)

**Links:**
- [Open Invention Network (OIN 2.0)](https://www.openinventionnetwork.com/)

---

If you were there and saw it differently, [email me](mailto:ezidav@gmail.com).
