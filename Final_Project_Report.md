# Final Project Report: ChatNet - Real-Time Communication Platform

*<div align="justify"><i>1. Motivation<br>The primary motivation for developing ChatNet stems from the rapid evolution of digital communication networks and the increasing demand for seamless, real-time, and resilient communication platforms. In today's interconnected world, understanding the underlying mechanisms of real-time data transmission over the internet—specifically WebSockets and WebRTC protocols—is paramount for network engineers and software developers. The motivation for choosing this particular project is rooted in the desire to bridge theoretical knowledge of Computer Networks with practical application development. By creating a fully functional chat and voice calling application from scratch, we aim to gain deep insights into peer-to-peer data streaming, network address translation (NAT) traversal techniques using STUN servers, asynchronous socket signaling, and secure token-based authentication. We want to understand the complexities involved in handling network latency, asynchronous event looping, full-duplex communication links, and cross-platform media exchanges. Ultimately, this effort serves as a hands-on laboratory environment to test, validate, and observe core network programming concepts, equipping us with the technical proficiency required to design scalable and robust network applications in the future.</i></div>*

---

## 2. Overview

### 2.1 Significance of the Project
The significance of the ChatNet project lies directly in its alignment with fundamental and advanced Computer Network paradigms. Structurally, it serves as an educational and practical milestone in understanding the Transport and Application layers of the OSI model. Its importance is highlighted by the integration of WebRTC, a complex domain involving UDP-based media transport, and Socket.io for fallback-reliant full-duplex TCP connections. 

The academic value of this work is substantial. Developing WebRTC connections involves complex session description handling (SDP) and dealing with ICE candidates to punch through network firewalls—a historically difficult area in peer-to-peer networking. The impact of completing this project is twofold: locally, it serves as a powerful demonstration of network programming capabilities, and broadly, the resulting architecture can be adapted as a communication module in larger enterprise systems, significantly reducing external API dependency costs.

### 2.2 Description of the Project
ChatNet is a comprehensive web-based real-time communication platform that facilitates instantaneous text messaging and peer-to-peer voice calling. The problem it attempts to solve is the abstraction of difficult networking concepts (like port-forwarding and signaling) into a user-friendly, responsive Single Page Application (SPA). 

The scope of this project encompasses a localized yet highly scalable approach. The platform allows users to register securely, authenticate their identities, view the real-time presence (online/offline status) of other registered users, and engage in direct one-to-one messaging. Furthermore, it allows users to establish immediate voice calls directly between their browsers without routing the audio stream through an intermediary centralized server (once a connection is established), utilizing STUN servers for public IP discovery. The system is distributed across a React-based frontend, a Node.js/Express backend for socket manipulation, and a Supabase cloud database for persistent authentication and file storage.

### 2.3 Background of the Project
The core background material providing the foundation for this project includes the official WebRTC API documentation provided by Mozilla Developer Network (MDN) and the WebSockets protocol specification (RFC 6455). Detailed networking materials and academic resources regarding Network Address Translation (NAT) traversal techniques (STUN/TURN) were investigated to comprehend how peer-to-peer relationships are formed across different subnets. 

The software packages adopted for bridging the theoretical gaps include `Socket.io` for event-based asynchronous signaling, and `Vite` combined with `React` for handling DOM states without interrupting active WebSocket connections. Cloud synchronization patterns were researched via `Supabase` to securely manage Data Definition Language (DDL) transactions via Row Level Security (RLS). 

### 2.4 Project Category
This project falls under the category of a **Product-based & Research-based Project**. It is product-based as it delivers a tangible, usable application with a modern User Interface (UI), capable of authenticating users and facilitating secure communication. Simultaneously, it holds a strong research-based foundation focused on the analysis of real-time network protocol performance, Quality of Service (QoS), and network signaling flows.

---

## 3. Features / Scope / Modules

**1. Real-Time WebRTC Peer-to-Peer Voice Calls**
The most significant and technically complex feature of ChatNet is the WebRTC implementation. It allows users to initiate and accept audio calls seamlessly. It handles the generation of SDP (Session Description Protocol) offers and answers, sending them over the Socket.io signaling channel. It utilizes a STUN server (`stun.l.google.com`) to identify public IP addresses when clients are hidden behind NATs, ensuring a direct peer-to-peer media stream connection is successfully established with high audio fidelity and minimal latency.

**2. Full-Duplex Socket.io Chat & Signaling System**
ChatNet employs a persistent, two-way connection channel. Instead of utilizing traditional HTTP polling models, this module guarantees instantaneous message delivery. Direct Messages (DMs) are validated on the server and routed securely to the exact authenticated socket session associated with the target user, enabling instant text synchronization.

**3. Distributed User Authentication & Security Profile**
This feature incorporates a robust security flow using JWT (JSON Web Tokens) managed via Supabase. It allows users to safely register and login using their email and passwords. More critically, the backend socket connections are secured and validated using the same JWT tokens during the handshake process, ensuring malicious nodes cannot spoof identities or inject random packets into the network.

**4. Real-Time Presence and Multi-Session Management**
The project manages user state in real-time. When a user connects, a `user:join` event is broadcasted, updating the global 'Online Users' list. A highly distinct element of this module is its 'Multi-session Support' capability. If a user logs into their account from both a mobile phone and a desktop simultaneously, the backend tracks both socket instances under the same identity, ensuring message deliveries and calls ring on all active devices. 

**5. Media Messaging Architecture**
Integrated with Cloud Object Storage (Supabase Buckets), the module lays the groundwork to upload images and recorded voice notes. Once uploaded efficiently, a unified resource identifier (URI) is published via the socket channel allowing the recipient to securely fetch and view the media content, regulated by Cloud Row Level Security (RLS) policies.

---

## 4. Project Planning

The project was executed by a pair of two engineering students (Student A and Student B). The responsibilities were distributed to ensure parallel development while maintaining cohesive integration.

**Team Distribution & Responsibilities:**
*   **Student A (Frontend & WebRTC Lead):** 
    *   Development of the React (Vite) Single Page Application.
    *   Integration of Supabase authentication hooks on the client-side.
    *   Implementation of the `useWebRTC` hooks, handling ICE candidate events, and media streams.
    *   UI/UX design, Chat Interface, and Call Dialog implementations.
*   **Student B (Backend, Socket Architecture & Database Lead):**
    *   Design and development of the Node.js/Express server.
    *   Structuring Socket.io event schemas, room management, and routing logic.
    *   Database schema design (profiles table) and Storage Bucket configuration in Supabase.
    *   Backend security validation, Session management, and signaling relay implementation.

**Project Schedule (Gantt Chart Approximation):**
*   **Week 1:** Requirement Analysis & Architecture Design (System Modeling, DB Schemas).
*   **Week 2:** Environment Setup (Supabase, Vite, Express) & Authentication implementation.
*   **Week 3:** Core Chat System (Socket.io handshake, direct messaging, multi-sessions).
*   **Week 4:** Real-Time Presence integration & Frontend UI development.
*   **Week 5:** WebRTC Signaling Skeleton (Offer/Answer/ICE routing on the server).
*   **Week 6:** Peer Connection integration (STUN config, Media device permissions).
*   **Week 7:** Media Upload Support (Images/Voice notes via Supabase Storage).
*   **Week 8:** System Testing, Bug Fixing, Network Logging, and Final Report Documentation.

---

## 5. Project Feasibility

**Technical Feasibility:**
The project is completely technically feasible. It heavily utilizes well-documented, modern open-source technologies (React 19, Node.js 20+, Socket.io v4). WebRTC, while complex, is now a unified standard supported natively by all modern browsers (Chrome, Firefox, Safari) avoiding the need for external plugins. The technical risk involves handling restrictive firewalls (Symmetric NATs) which can block STUN requests; however, testing within generalized network layers proves highly successful. 

**Economic Feasibility:**
ChatNet is exceptionally economically feasible. Since it is constructed utilizing open-source frameworks and technologies, there are zero licensing costs for the core code. For hosting and database operations, Supabase provides a very generous free tier that perfectly accommodates academic and developmental phases. Utilizing Google’s free public STUN servers removes the cost of initial infrastructure setup. Operational costs remain approximately $0 during the development and academic evaluation lifecycle.

**Schedule Feasibility:**
Designed with an 8-week structured roadmap, the project is highly feasible regarding schedule constraints. By strategically dividing the application into modular components (Auth, Chat, Audio) and splitting the workload synchronously between the two group members (Client vs Server), dependencies were minimized. WebRTC was designated to the later weeks to ensure the core signaling baseline was perfectly stable prior to initiating media streaming protocols.

---

## 6. Hardware and Software Requirements

**Hardware Requirements:**
*   **Servers:** Can be executed on Standard Cloud VMs (e.g., AWS EC2 t3.micro/t2.micro, Heroku, or Render free tiers) containing a minimum of 1 vCPU and 1 GB RAM.
*   **Development Machines:** Standard PC or Laptop (Intel i3/Ryzen 3 minimum equivalent), 8GB RAM, 20GB free SSD storage.
*   **Client Devices:** Any device (PC, Smartphone, Tablet) with a modern web browser.
*   **Peripherals:** A working Microphone and Speaker/Headset are strictly required for the WebRTC voice calling module.

**Software Requirements:**
*   **Runtime Environment:** Node.js (v18.x or v20.x LTS).
*   **Package Manager:** NPM (Node Package Manager).
*   **Frontend Framework:** React.js (v19) bundled using Vite.
*   **Backend Server:** Express.js framework running on Node environment.
*   **Real-time Protocol library:** Socket.io (Client and Server packages).
*   **Database & Auth Provider:** Supabase Cloud Platform (PostgreSQL database internally).
*   **Client Browser:** Google Chrome v90+, Mozilla Firefox v85+, or Apple Safari v14+ (Must support web standards for WebRTC / getUserMedia API).
*   **Version Control:** Git & GitHub.
*   **Code Editor:** Visual Studio Code.

---

## 7. Diagrammatic Representation of the Overall System

*(Please ensure this system block diagram is reproduced or imported as an actual flowchart/diagram in your finalized MS Word/PDF document)*

```
[ Client A (Browser) ]                                  [ Client B (Browser) ]
      |      |                                                |      |
      |      |-----------(3) WebRTC Peer Data / Audio --------|      |
      |                                                              |
      | (1) WebSocket (Socket.io)                (1) WebSocket (Socket.io)
      |                Signaling / Text Chat                         |
      V                                                              V
=============================================================================
|                            Node.js Backend Server                         |
|   [ Express Router ]       [ Socket.io Event Hub ]     [ JWT Validator ]  |
=============================================================================
                     |                  |                 |
                     | (2) API Calls    |                 |
                     V                  |                 V
=============================================================================
|                              Supabase Cloud                               |
|   [ PostgreSQL DB (Profiles) ]    [ Auth Engine ]     [ Media Storage ]   |
=============================================================================
```

**Figure 1.** *Overall System Architecture Diagram of ChatNet showing the three core layers (Clients, Application Backend, and Cloud Platform). Line (1) illustrates the persistent Socket.io connection for chat and signaling. Line (2) represents the HTTPS REST communication for authentication and profile resolution. Line (3) illustrates the direct Peer-to-Peer WebRTC media stream established post-signaling.*

---

## 8. References

[1] M. B. Jones, J. Bradley, and N. Sakimura, "JSON Web Token (JWT)", RFC 7519, IETF, May 2015, pp. 1-30.
[2] I. Fette and A. Melnikov, "The WebSocket Protocol", RFC 6455, IETF, December 2011.
[3] J. Rosenberg, R. Mahy, P. Matthews, and D. Wing, "Session Traversal Utilities for NAT (STUN)", RFC 5389, IETF, October 2008.
[4] Mozilla Developer Network (MDN), "WebRTC API Documentation", Mozilla Foundation, [Online System Reference].
[5] Socket.io Development Team, "Socket.io Documentation v4.x", [Online System Reference].
[6] Supabase Inc., "Supabase Architecture and PostgreSQL Documentation", San Francisco, CA, 2024.
