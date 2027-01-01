local obj = {}
obj.__index = obj
obj.name = "ScreenSharingLoDPI"

local targetName = "Screen Sharing Virtual Display"
local betterDisplay = "/Applications/BetterDisplay.app/Contents/MacOS/BetterDisplay"

local function disableHiDPI(id, session)
  session.timer = nil
  local screen = hs.screen.find(id)
  if not screen or screen:name() ~= targetName then
    return
  end

  local mode = screen:currentMode()
  if mode and mode.scale == 1 then
    return
  end

  session.task = hs.task.new(betterDisplay, function(code, stdout, stderr)
    session.task = nil
    if code ~= 0 then
      print("ScreenSharingLoDPI: BetterDisplay failed", code, stdout, stderr)
    end
  end, { "set", "-displayID=" .. id, "-hiDPI=off" })

  if not session.task or not session.task:start() then
    session.task = nil
    print("ScreenSharingLoDPI: could not start " .. betterDisplay)
  end
end

local function cancel(session)
  if session.timer then
    session.timer:stop()
  end
  if session.task then
    session.task:setCallback(nil)
    session.task:terminate()
  end
end

function obj:update()
  local connected = {}
  for _, screen in ipairs(hs.screen.allScreens()) do
    if screen:name() == targetName and screen:id() > 0 then
      local id = screen:id()
      local session = self.sessions[id]
      if not session then
        -- Wait for BetterDisplay to detect the display. Resizing must not reapply the mode.
        session = {}
        session.timer = hs.timer.doAfter(2, function()
          disableHiDPI(id, session)
        end)
      end
      connected[id] = session
    end
  end

  for id, session in pairs(self.sessions) do
    if not connected[id] then
      cancel(session)
    end
  end
  self.sessions = connected
end

function obj:start()
  self:stop()
  self.watcher = hs.screen.watcher.new(function()
    self:update()
  end):start()
  self:update()
  return self
end

function obj:stop()
  if self.watcher then
    self.watcher:stop()
    self.watcher = nil
  end
  for _, session in pairs(self.sessions or {}) do
    cancel(session)
  end
  self.sessions = {}
  return self
end

return obj
