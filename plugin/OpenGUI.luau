--!strict
-- OpenGUI Roblox Studio Plugin
-- Connects to local OpenGUI server (http://127.0.0.1:43110) via HttpService
-- Zero cloud accounts, zero pairing codes, full Undo support.

local HttpService = game:GetService("HttpService")
local StarterGui = game:GetService("StarterGui")
local Selection = game:GetService("Selection")
local ChangeHistoryService = game:GetService("ChangeHistoryService")

local toolbar = plugin:CreateToolbar("OpenGUI")
local toggleButton = toolbar:CreateButton(
	"OpenGUI",
	"Open OpenGUI Open-Source Bridge",
	"rbxassetid://6031280882"
)

local widgetInfo = DockWidgetPluginGuiInfo.new(
	Enum.InitialDockState.Float,
	false,
	true,
	340,
	320,
	280,
	240
)

local widget = plugin:CreateDockWidgetPluginGui("OpenGUIWidget_Float", widgetInfo)
widget.Title = "OpenGUI Bridge (Open Source)"

-- Build Plugin UI
local rootFrame = Instance.new("Frame")
rootFrame.Size = UDim2.fromScale(1, 1)
rootFrame.BackgroundColor3 = Color3.fromRGB(17, 24, 39)
rootFrame.BorderSizePixel = 0
rootFrame.Parent = widget

local padding = Instance.new("UIPadding")
padding.PaddingTop = UDim.new(0, 12)
padding.PaddingBottom = UDim.new(0, 12)
padding.PaddingLeft = UDim.new(0, 12)
padding.PaddingRight = UDim.new(0, 12)
padding.Parent = rootFrame

local layout = Instance.new("UIListLayout")
layout.Padding = UDim.new(0, 8)
layout.SortOrder = Enum.SortOrder.LayoutOrder
layout.Parent = rootFrame

local statusLabel = Instance.new("TextLabel")
statusLabel.LayoutOrder = 1
statusLabel.Size = UDim2.new(1, 0, 0, 26)
statusLabel.BackgroundColor3 = Color3.fromRGB(31, 41, 55)
statusLabel.TextColor3 = Color3.fromRGB(248, 113, 113)
statusLabel.Font = Enum.Font.GothamBold
statusLabel.TextSize = 13
statusLabel.Text = "Status: Disconnected"
statusLabel.BorderSizePixel = 0
statusLabel.Parent = rootFrame

local statusCorner = Instance.new("UICorner")
statusCorner.CornerRadius = UDim.new(0, 6)
statusCorner.Parent = statusLabel

local urlBox = Instance.new("TextBox")
urlBox.LayoutOrder = 2
urlBox.Size = UDim2.new(1, 0, 0, 30)
urlBox.BackgroundColor3 = Color3.fromRGB(31, 41, 55)
urlBox.TextColor3 = Color3.fromRGB(243, 244, 246)
urlBox.PlaceholderText = "http://127.0.0.1:43110"
urlBox.Text = "http://127.0.0.1:43110"
urlBox.Font = Enum.Font.Code
urlBox.TextSize = 12
urlBox.ClearTextOnFocus = false
urlBox.BorderSizePixel = 0
urlBox.Parent = rootFrame

local urlCorner = Instance.new("UICorner")
urlCorner.CornerRadius = UDim.new(0, 6)
urlCorner.Parent = urlBox

local connectBtn = Instance.new("TextButton")
connectBtn.LayoutOrder = 3
connectBtn.Size = UDim2.new(1, 0, 0, 34)
connectBtn.BackgroundColor3 = Color3.fromRGB(37, 99, 235)
connectBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
connectBtn.Font = Enum.Font.GothamBold
connectBtn.TextSize = 14
connectBtn.Text = "Connect to OpenGUI"
connectBtn.BorderSizePixel = 0
connectBtn.Parent = rootFrame

local btnCorner = Instance.new("UICorner")
btnCorner.CornerRadius = UDim.new(0, 6)
btnCorner.Parent = connectBtn

local logLabel = Instance.new("TextLabel")
logLabel.LayoutOrder = 4
logLabel.Size = UDim2.new(1, 0, 1, -118)
logLabel.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
logLabel.TextColor3 = Color3.fromRGB(148, 163, 184)
logLabel.Font = Enum.Font.Code
logLabel.TextSize = 11
logLabel.TextXAlignment = Enum.TextXAlignment.Left
logLabel.TextYAlignment = Enum.TextYAlignment.Top
logLabel.TextWrapped = true
logLabel.Text = "Ready. Enable Allow HTTP Requests in Game Settings -> Security."
logLabel.BorderSizePixel = 0
logLabel.Parent = rootFrame

local logCorner = Instance.new("UICorner")
logCorner.CornerRadius = UDim.new(0, 6)
logCorner.Parent = logLabel

local function logMessage(msg: string)
	logLabel.Text = os.date("%H:%M:%S") .. " | " .. msg
end

local function parseColor3(val: any): Color3
	if typeof(val) == "string" then
		local hex = string.gsub(val, "^#", "")
		if #hex == 6 then
			local r = tonumber(string.sub(hex, 1, 2), 16) or 255
			local g = tonumber(string.sub(hex, 3, 4), 16) or 255
			local b = tonumber(string.sub(hex, 5, 6), 16) or 255
			return Color3.fromRGB(r, g, b)
		end
	elseif typeof(val) == "table" then
		local r = tonumber(val.r) or 255
		local g = tonumber(val.g) or 255
		local b = tonumber(val.b) or 255
		if r <= 1 and g <= 1 and b <= 1 then
			return Color3.new(r, g, b)
		end
		return Color3.fromRGB(r, g, b)
	end
	return Color3.new(1, 1, 1)
end

local function parseUDim2(val: any): UDim2
	if typeof(val) ~= "table" then
		return UDim2.new(0, 0, 0, 0)
	end
	local fallbackOffset = tonumber(val.offset) or 0
	return UDim2.new(
		tonumber(val.xScale) or 0,
		tonumber(val.xOffset) or fallbackOffset,
		tonumber(val.yScale) or 0,
		tonumber(val.yOffset) or fallbackOffset
	)
end

local function parseUDim(val: any): UDim
	if typeof(val) == "table" then
		return UDim.new(tonumber(val.scale) or 0, tonumber(val.offset) or 0)
	end
	return UDim.new(0, tonumber(val) or 0)
end

local ENUM_MAP: { [string]: any } = {
	ZIndexBehavior = Enum.ZIndexBehavior,
	ScaleType = Enum.ScaleType,
	TextXAlignment = Enum.TextXAlignment,
	TextYAlignment = Enum.TextYAlignment,
	FillDirection = Enum.FillDirection,
	HorizontalAlignment = Enum.HorizontalAlignment,
	VerticalAlignment = Enum.VerticalAlignment,
	SortOrder = Enum.SortOrder,
	DominantAxis = Enum.DominantAxis,
	ApplyStrokeMode = Enum.ApplyStrokeMode,
	Font = Enum.Font,
}

local function applyProperties(inst: Instance, className: string, props: { [string]: any }?)
	if typeof(props) ~= "table" then
		return
	end
	local target: any = inst
	for key, val in pairs(props) do
		if key == "Name" then
			continue
		end
		pcall(function()
			if key == "Position" or key == "Size" or key == "CellSize" or key == "CellPadding" then
				target[key] = parseUDim2(val)
			elseif key == "AnchorPoint" and typeof(val) == "table" then
				target[key] = Vector2.new(tonumber(val.x) or 0, tonumber(val.y) or 0)
			elseif key == "CornerRadius" or key == "Padding" or key == "PaddingTop" or key == "PaddingBottom" or key == "PaddingLeft" or key == "PaddingRight" then
				target[key] = parseUDim(val)
			elseif key == "SliceCenter" and typeof(val) == "table" then
				target[key] = Rect.new(
					tonumber(val.minX) or 0,
					tonumber(val.minY) or 0,
					tonumber(val.maxX) or 0,
					tonumber(val.maxY) or 0
				)
			elseif key == "Color" and className == "UIGradient" and typeof(val) == "table" then
				local keypoints = {}
				for _, stop in ipairs(val) do
					table.insert(keypoints, ColorSequenceKeypoint.new(tonumber(stop.time) or 0, parseColor3(stop.color)))
				end
				if #keypoints >= 2 then
					target.Color = ColorSequence.new(keypoints)
				end
			elseif key == "Transparency" and className == "UIGradient" and typeof(val) == "table" then
				local keypoints = {}
				for _, stop in ipairs(val) do
					table.insert(keypoints, NumberSequenceKeypoint.new(tonumber(stop.time) or 0, tonumber(stop.value) or 0))
				end
				if #keypoints >= 2 then
					target.Transparency = NumberSequence.new(keypoints)
				end
			elseif key == "BackgroundColor3" or key == "TextColor3" or key == "ImageColor3" or key == "Color" or key == "BorderColor3" or key == "ScrollBarImageColor3" then
				target[key] = parseColor3(val)
			elseif ENUM_MAP[key] and typeof(val) == "string" then
				local enumType: any = ENUM_MAP[key]
				target[key] = enumType[val]
			else
				target[key] = val
			end
		end)
	end
end

local function buildInstanceTree(node: { [string]: any }, parent: Instance): (number, number)
	local className = tostring(node.className)
	local inst = Instance.new(className)
	inst.Name = tostring(node.name or className)
	applyProperties(inst, className, node.properties)
	inst.Parent = parent

	local instancesCount = 1
	local scriptsCount = if className == "LocalScript" then 1 else 0

	if typeof(node.children) == "table" then
		for _, child in ipairs(node.children) do
			local ci, cs = buildInstanceTree(child, inst)
			instancesCount += ci
			scriptsCount += cs
		end
	end

	return instancesCount, scriptsCount
end

local function resolveTargetParent(targetName: string?): Instance
	if targetName == "Selection" then
		local sel = Selection:Get()
		if #sel > 0 then
			return sel[1]
		end
	end
	return StarterGui
end

local connected = false
local pollThread: thread? = nil

local function sendAck(baseUrl: string, jobId: string, status: string, instancesCreated: number, scriptsCreated: number, errMsg: string?)
	pcall(function()
		HttpService:RequestAsync({
			Url = baseUrl .. "/api/studio/ack",
			Method = "POST",
			Headers = { ["Content-Type"] = "application/json" },
			Body = HttpService:JSONEncode({
				id = jobId,
				status = status,
				instancesCreated = instancesCreated,
				scriptsCreated = scriptsCreated,
				error = errMsg,
			}),
		})
	end)
end

local function startPolling()
	if pollThread then
		task.cancel(pollThread)
	end
	pollThread = task.spawn(function()
		while connected do
			local baseUrl = string.gsub(urlBox.Text, "/+$", "")
			local ok, res = pcall(function()
				return HttpService:RequestAsync({
					Url = baseUrl .. "/api/studio/poll",
					Method = "GET",
				})
			end)

			if ok and res.Success then
				statusLabel.Text = "Status: Connected"
				statusLabel.TextColor3 = Color3.fromRGB(74, 222, 128)
				local decodeOk, data = pcall(function()
					return HttpService:JSONDecode(res.Body)
				end)
				if decodeOk and typeof(data) == "table" and typeof(data.jobs) == "table" then
					for _, job in ipairs(data.jobs) do
						local parentInst = resolveTargetParent(job.targetParent)
						local buildOk, countOrErr, scriptCount = pcall(buildInstanceTree, job.uiTree, parentInst)
						if buildOk then
							ChangeHistoryService:SetWaypoint("OpenGUI Import: " .. tostring(job.uiTree.name))
							sendAck(baseUrl, job.id, "applied", countOrErr :: number, scriptCount :: number, nil)
							logMessage(string.format("Imported %s (%d instances)", tostring(job.uiTree.name), countOrErr :: number))
						else
							sendAck(baseUrl, job.id, "failed", 0, 0, tostring(countOrErr))
							logMessage("Import failed: " .. tostring(countOrErr))
						end
					end
				end
			else
				statusLabel.Text = "Status: Server unreachable"
				statusLabel.TextColor3 = Color3.fromRGB(251, 191, 36)
			end

			task.wait(1.2)
		end
	end)
end

connectBtn.MouseButton1Click:Connect(function()
	connected = not connected
	if connected then
		connectBtn.Text = "Disconnect"
		connectBtn.BackgroundColor3 = Color3.fromRGB(220, 38, 38)
		statusLabel.Text = "Status: Connecting..."
		statusLabel.TextColor3 = Color3.fromRGB(251, 191, 36)
		logMessage("Polling " .. urlBox.Text)
		startPolling()
	else
		if pollThread then
			task.cancel(pollThread)
			pollThread = nil
		end
		connectBtn.Text = "Connect to OpenGUI"
		connectBtn.BackgroundColor3 = Color3.fromRGB(37, 99, 235)
		statusLabel.Text = "Status: Disconnected"
		statusLabel.TextColor3 = Color3.fromRGB(248, 113, 113)
		logMessage("Disconnected.")
	end
end)

toggleButton.Click:Connect(function()
	widget.Enabled = not widget.Enabled
end)
