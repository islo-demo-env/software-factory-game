# Patch Bay

Install with the Machine install action (Node 22 and `npm ci`). There is no compilation step. The test action runs the existing dock interaction suite.

Start the component and open port 8080. Choose Loop or Till, then use WASD and Space to move and interact. For the verification goal, choose Loop and observe the menu disappear and the factory game begin. Use + Local for another keyboard seat; the README lists controls.

The repository HTTP/WebSocket server binds port 8080 on all interfaces. Room URL fragments grant access to that room; keep room links private. Stop through the Machine stop action. Runtime PID and logs live in ignored `node_modules/.cache/islo/patch-bay/`; room saves use the repository's ignored `save-*.json` files.
