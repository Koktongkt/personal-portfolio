---
title: How do you optimize an LLM / Agent?
date: 2026-12-29 11:30
kind: finding
topic: agents
show: yes
---

## Question

We all know how to use a LLM (in a chat system) or even an agent, but how do we optimize its usage?

## Why

As we all know, frontier LLMs & their platform agents are expensive, especially for their top models like GPT-Astra and Claude Fable. Those are extremely powerful models, but it comes at a high cost. Simple subscription plans like ChatGPT's plus and Claude's pro usage limits will melt like butter if you irresponsibility use them to complete your tasks/projects. There are definitely certain ways and pointers to optimize their usage but disclaimer, there is only so much we can optimize for using top tier frontier models. In the long run, hopefully their token costs decrease rapidly when compute and energy is no longer a constraint. Then at that time, we won't really need to care about token consumptions anymore.

## What I tried

The general idea we need to understand is for a given LLM/Agent, number of input and output tokens are the key to the costs. So, reducing either one of them or both will therefore reduce our costs, in our subscription cases, our weekly/5-hour usage limits. For input tokens for Agent, there are multiple things that go in, things like memory (memory provider or in-built memory from your platform), MCP Servers/tools, skills, system prompt, conversation history, and even SOUL.md, conversation history, user prompt, RAG/knowledge Base from web searches, down to agent loops, etc. Understand all/most of them and you will already kind of understand what is powering an agent, the harness. You can refer to official guides for Agent Harness like Microsoft, OpenAI, Grok, Anthropic, etc. Below are some ways I personally tried (definitely not exhuastive): 

1. For open-source (sub-frontier lab) agentic harness like Hermes, create separate profile with their specific skills. (It depends on whether you have a consistent use case for a specialized agent.) Agent harness for skills has an algorithm for skills revelation. (In case you are unsure what skills are, they are just markdown file(s) with SKILL.md that contains procedural knowledge so an agent will know how to perform certain tasks in the correct steps.) The algorithm is called progressive disclosure, which slowly by slowly reveals skills title/descriptions/procedures. If an agent has too many skills, then too much of these is loaded and it becomes a waste of context token prompts for the agents. So having actual useful/specialized skills is quite important, as the benefit is more efficient skill search and lesser context prompt loaded.
2. For more complicated/long standing projects, plan properly for each prompt/tasks before starting a conversation. An Agent harness does have a tasks breakdown but make sure before you start using the agent, you already have an initial architecture/project direction in mind (You could even get the LLM to create one based on your understanding and ask it to improve it). There are plugins for all if not most agentic platforms such as kanban board that will assist in task/project breakdown in phases. The reason for this is to avoid long conversation history that will result in context poisoning for an agent. Overtime, the performance of the agent will deteriorate due to too many tokens in its context prompt. Needless to say, even if auto compact exists to shrink such wordy context, most of the useful details might be watered down due to compact acting on the entire conversation which includes the useful and not useful ones.
3. Model Routing. When complex projects are broken down into phases and phases are broken down into tasks, we can also decide the models for each tasks/in general, in agent harness, subagents will be summoned to tackle each of those tasks. For simpler tasks, we usually don't need frontier model at thinking mode, etc. For example, GPT-Luna is excellent for web searches and costs significantly lesser than its counterparts like Sol and Astra. For open-source harness like hermes, we do have the flexibility to configure what kind of models we should use for which kind of tasks in general. But for other closed sourced platforms like Codex / Claude Code / Grok, all these may already be happening underneath.


## What's next

[YOUR NEXT STEP]
