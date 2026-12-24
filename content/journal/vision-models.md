---
title: What makes an LLM becomes an agent?
date: 2026-12-25 10:30
kind: note
show: yes
---

## Question

We all hear Large Language Models (LLMs) as a very common buzzword, then all of a sudden, Agents keep coming up. What is the difference?

## What I found

The very basis of LLMs was created/designed as another technique to find patterns based on a given input, which is similar to other machine learning models. That is why deep learning like LLMs with their Transformers architecture is actually a subset of machine learning, which is then a subset of artificial intelligence.  
In the initial stages (around 2022?) when ChatGPT came out, it was mostly a question-and-answer system, like a traditional rule-based (frustrating) chatbot but definitely more supercharged with intelligence as it was extremely effective at finding the correct patterns (answer) based on what we give it. Thus, just by using LLM by itself, we will mostly only be able to implement a Q-And-A chatbot.

Then, comes the next step of development that further pushes LLMs to the next level to more than just QA. What if we could use its pattern recognition ability to ultimately make a decision or act for us? Yes, we could, and they are called agents. Agents are LLMs wrapped with an ecosystem of features/tools/algorithms, that allows the LLMs to take an action. In a more technical term, we call it the harness. With a good harness, agents would be better and better at making decisions, reaching the outcomes that you want with less prompt and nowadays, even a single simple prompt will be able to do it! Of course, on the other hand too, a good harness with a not so good LLM, will also have poorer performance. This is because ultimately, the harness builds a good enough system and context prompt that the LLM will utilize to make the final decision. There are many harness today, even we can build our own harness but that depends if our use-case requires to really build a specific one. Else, most of the open-source/closed-source harness is good enough to be used. A harness can contain tools (plugins, skills, mcps, etc), evals and loops, tasks-breakdowns, memory building, self-learning/improvement algorithm and many more. We can delve into that in another note.


## What I tested

The more primitive or what started the agent movement I believe came from LangGraph / LangChain, where we could build workflows for our LLMs to reason and follow through. Since LLMs are probabilistic in nature due to their pattern recognition ability, build workflows with nodes and edges are a way to make them more deterministic. By analogy, its like a ball will be able to roll down a hill, but we should create the path(s) that we want for it if we want the ball to roll to our desired destination.
So I tested LangGraph before, it definitely is fun to build logical workflows and think of the scenarios to solve a problem, but it is considered more software development heavy, so not really suitable for retails.
For more junior/mid developers, I think OpenClaw, Hermes and some other open-sourced harness platform like OpenCode are a good balanced selection to use. There is an option to allow more developer like configuration (you can literally go to the backend and make changes), and also you can just configure it with UI or even ask the agent to change/do it for you. Claude code and codex, devin, etc are also good harness but they have more specific use cases like software engineering.
For retails currently, Grok Bot, Muse, Dots and Duets are the well-known few. Personally, I tried Grok Bot, it really is super user-friendly, any changes can be made through just by talking to the bot, and a new bot can be created by asking the main bot to create for you (I believe all other platforms does also allow this).

## Conclusion

There aren't really a winner takes all platform right now. Every frontier AI/open-source community are constantly developing to push agents and its platform to the next step, so currently, the only way is to keep trying time to time and look at feedback online to decide which is best suited for you. In the end, as LLMs keeps improving by iterations of RL, the only thing that makes you decide is how much you like that agentic platform.
