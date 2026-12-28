/* 简体中文. Left: the English text used in the code. Right: the translation.
   Words in {braces} are filled in by the app. Chinese needs only one form for counted things. */
LANGS.zh = {
  name: '简体中文',
  text: {
    // Always visible
    'Find': '查找', 'Add': '添加', 'Plan': '平面图', 'Top': '俯视', 'Walls': '墙壁', 'Fit': '适应', 'Bigger': '放大',
    '3D plan of the home': '家的 3D 平面图', 'Undo': '撤销', 'Undone': '已撤销', 'Saved': '已保存', 'Remove': '移除',
    'Cancel': '取消', 'Language': '语言', 'Less': '减少', 'More': '增加', 'Loading your home…': '正在加载你的家…',
    'Name': '名称', 'Optional, such as “Medicine”': '可选，例如“药品”', 'Grid {size}': '网格 {size}',

    // Counted things
    '{n} items': { other: '{n} 件物品' }, '{n} matches': { other: '{n} 个结果' }, '{n} pieces': { other: '{n} 件' }, '{n} photos': { other: '{n} 张照片' },
    '{n} storage places': { other: '{n} 个收纳处' }, '{n} things to check': { other: '{n} 处需要检查' },

    // Hints on the plan
    'Tap a compartment to see what is inside': '点按格子查看里面的物品',
    'Tap a compartment to choose where this goes': '点按格子选择存放位置',
    'Drag furniture to move it. Tap a room or rack to edit it': '拖动家具可移动，点按房间或架子可编辑',
    'Drag the floor to move the room, drag the yellow ball to resize it': '拖动地面移动房间，拖动黄色圆球调整大小',
    'Drag to move. It snaps to walls': '拖动可移动，会自动靠墙',
    'Orange pieces have something to check': '橙色标记的家具需要检查',
    'Position fixed. Choose Unfix position to move it': '位置已固定。要移动请先取消固定',
    'The 3D plan needs a browser with WebGL. Everything else still works.': '3D 平面图需要支持 WebGL 的浏览器。其他功能仍可使用。',
    'Preview, not saved yet': '预览，尚未保存',
    'This is fixed. Tap it and choose Unfix position to move it': '位置已固定。点按它并取消固定后才能移动',

    // Start
    'Draw your home once, then always know where your things are.': '画一次你的家，以后随时知道东西放在哪里。',
    'Enter my rooms': '输入我的房间', 'Takes about two minutes. You only need rough room sizes.': '大约需要两分钟，只需房间的大概尺寸。',
    'Or start from an example': '或者从示例开始', 'Use “{name}”': '使用“{name}”', 'Restore a backup': '恢复备份',
    'Everything stays in this browser. Nothing is sent anywhere.': '所有内容只保存在此浏览器中，不会发送到任何地方。',
    'Choose a new layout': '选择新的布局',
    'The new layout replaces your current rooms and racks.': '新布局会替换你现在的房间和家具。',
    'Your items are kept, but each one will need a place again.': '物品会保留，但需要重新选择位置。',
    'Keep my current plan': '保留当前平面图', 'Layout replaced': '布局已替换', 'Saved. Now shape it like your home.': '已保存。现在可以调整成你家的样子。',
    'Step {a} of {b}': '第 {a} 步，共 {b} 步', 'Which rooms do you have?': '你家有哪些房间？',
    'Rough sizes are fine. You can move the rooms and change everything later.': '大概尺寸即可。之后可以移动房间并修改所有内容。',
    'Width in metres': '宽度（米）', 'Length in metres': '长度（米）', 'Remove {name}': '移除{name}', 'Add a room': '添加房间',
    'Next: furniture': '下一步：家具', 'What stands in each room?': '每个房间里有什么？', 'It is placed along the walls for you. Drag it to the right spot afterwards.': '家具会自动靠墙摆放，之后可以拖到正确的位置。',
    'More furniture for {name}': '更多家具：{name}', 'Add furniture…': '添加家具…', 'No space left for: {list}': '放不下：{list}',
    'Create my home': '创建我的家', 'Back': '返回', 'Room 1': '房间 1', 'Add at least one room': '请至少添加一个房间',
    'Pick a layout first, so there is somewhere to put things': '请先选择布局，这样才有地方放东西',
    'Total {area}': '共 {area}',

    // Searching and items
    'What are you looking for?': '你在找什么？', 'Search your things': '搜索你的物品', 'Needs a place': '未选位置', 'Expiring': '即将过期',
    '{items}, newest first': '{items}，最新的在前', 'Showing the first 200. Search to narrow it down.': '仅显示前 200 件。请搜索以缩小范围。',
    'Nothing matches “{q}”.': '没有找到“{q}”。', 'Nothing matches this filter.': '没有符合此筛选的物品。', 'Add it as a new item': '添加为新物品',
    'Nothing recorded yet': '还没有记录', 'Start with one rack. Take a photo, give it a name, tap the compartment. Search will light it up on the plan.': '从一个架子开始：拍照、取名、点按格子。搜索时它会在平面图上亮起。',
    'Add the first item': '添加第一件物品', 'Photo to sort': '待整理的照片', 'All items': '所有物品', 'This item is no longer here.': '此物品已不存在。',
    'This item does not have a place yet.': '此物品还没有选择位置。', 'Photo of {name}': '{name}的照片', 'Photo': '照片', 'Edit or move': '编辑或移动',
    'Give it a place': '选择位置', 'Delete': '删除', 'Deleted {name}': '已删除{name}', 'Where it was before': '以前的位置', 'Updated {date}': '更新于 {date}', 'Expires {date}': '{date} 到期',
    'Expired': '已过期', 'Expires today': '今天到期', 'Expires in {n} days': { other: '{n} 天后到期' },

    // Places
    'Rack': '架子', 'Inside': '里面', 'Row {n}': '第 {n} 行', 'Column {n}': '第 {n} 列', 'Compartment not set': '未选格子', 'Loose in the room': '放在房间里', 'inside {box}': '在{box}里', 'Here': '这里',

    // Rack contents
    'Search': '搜索', 'This rack is no longer here.': '此家具已不存在。', 'Row 1 is the top': '第 1 行在最上面', 'Front view, row 1 is the top': '正面图，第 1 行在最上面', 'empty': '空',
    'Name for {cell}': '{cell}的名称', 'Add an item here': '在这里添加物品', 'Add an item to this rack': '添加物品到这里',
    'This compartment is empty.': '这个格子是空的。', 'Nothing recorded here yet.': '这里还没有记录。', 'Marked as not finished': '已标记为未完成', 'Marked as finished': '已标记为完成',
    'Finished {date}': '完成于 {date}', 'Mark as fully recorded': '标记为已全部记录', 'Edit rack': '编辑家具',

    // Plan
    'Your home': '你的家', 'Recording progress': '记录进度', '{done} of {all} fully recorded, {items} so far': '{all}中已完成 {done} 个，目前共 {items}',
    'Fix everything': '全部固定', 'Unfix everything': '全部取消固定', 'Whole plan fixed': '整个平面图已固定', 'Whole plan unfixed': '整个平面图已取消固定',
    'All positions are fixed, so nothing moves by accident.': '所有位置都已固定，不会被误移动。', '{n} of {all} rooms and furniture are fixed.': '{all} 个房间和家具中已固定 {n} 个。',
    'Fixed rooms and furniture cannot be dragged by accident.': '固定后，房间和家具不会被误拖动。',
    'Add to the plan': '添加到平面图', 'Room': '房间', 'Room {n}': '房间 {n}', 'Room added': '已添加房间', '{name} added. Drag it into place': '已添加{name}。请拖到正确位置',
    'Edit room': '编辑房间', 'Outside any room': '在所有房间之外', 'Fixed': '已固定', 'Finished': '已完成', 'Not started': '未开始',
    'Floors': '楼层', 'Floor': '楼层', 'Floor {n}': '楼层 {n}', 'Floor name': '楼层名称', 'Ground floor': '一楼', 'Floor added': '已添加楼层', 'Floor removed': '已移除楼层', 'Add a floor': '添加楼层', 'Only an empty floor can be removed': '只能移除空的楼层',
    'Undo last change': '撤销上次更改', 'Choose another layout': '选择其他布局', 'Download list (CSV)': '下载清单 (CSV)', 'Download backup': '下载备份', 'Restore backup': '恢复备份',
    'Backup and settings': '备份与设置', 'Your home is saved only in this browser.': '你的家只保存在此浏览器中。',

    // Backup reminder and installing
    'Last backup: {date}': '上次备份：{date}', 'No backup yet.': '还没有备份。', 'Time for a backup': '该备份了', 'Later': '以后再说', 'Install as an app': '安装为应用',
    'To install on iPhone or iPad: tap Share, then Add to Home Screen. The installed app starts empty, so download a backup first and restore it there.': '在 iPhone 或 iPad 上安装：点按“分享”，再点按“添加到主屏幕”。安装后的应用是空的，请先下载备份，再在其中恢复。',

    // Google Drive
    'Everything stays in this browser, unless you connect your own Google Drive.': '所有内容只保存在此浏览器中，除非你连接自己的 Google 云端硬盘。',
    'Get my plan from Google Drive': '从 Google 云端硬盘获取我的平面图', 'Sync with Google Drive': '与 Google 云端硬盘同步', 'Connect Google Drive': '连接 Google 云端硬盘', 'Sync now': '立即同步', 'Disconnect this device': '断开此设备', 'Privacy': '隐私',
    'See the same plan and photos on your phone and computer. Connect each device to the same Google account.': '在手机和电脑上查看相同的平面图和照片。请用同一个 Google 账号连接每台设备。',
    'Your data goes only to a hidden folder in your own Google Drive. This app cannot see your other files.': '数据只会存入你自己的 Google 云端硬盘中的隐藏文件夹。此应用无法看到你的其他文件。',
    'Changes sync by themselves while the app is open. Google asks for a new tap after about an hour.': '应用打开时会自动同步。大约一小时后，Google 会要求你再点按一次。',
    'Syncing…': '正在同步…', 'Tap to continue syncing.': '点按以继续同步。', 'Last synced: {time}': '上次同步：{time}', 'Google Drive sync is paused.': 'Google 云端硬盘同步已暂停。',
    'Connected. Your plan is now in your Google Drive.': '已连接。你的平面图已存入你的 Google 云端硬盘。', 'Ready. Tap once more.': '已就绪，请再点按一次。',
    'There is already a different plan in your Google Drive. Which one do you want to keep?': '你的 Google 云端硬盘中已有另一份平面图。你想保留哪一份？',
    'Keep the plan from Google Drive': '保留 Google 云端硬盘中的平面图', 'The plan on this device is replaced. A backup of it is downloaded first.': '此设备上的平面图会被替换，替换前会先下载一份备份。',
    'Keep the plan on this device': '保留此设备上的平面图', 'The plan in Google Drive is deleted. This cannot be undone.': 'Google 云端硬盘中的平面图会被删除，且无法撤销。',
    'Google Drive access was not allowed.': '未获得 Google 云端硬盘的访问权限。', 'The browser blocked the Google window. Allow pop-ups and try again.': '浏览器拦截了 Google 窗口。请允许弹出窗口后重试。',
    'Google cannot be reached. Check your connection.': '无法连接 Google。请检查网络。', 'Your Google Drive is full.': '你的 Google 云端硬盘已满。', 'Google Drive did not accept the sync. Try again later.': 'Google 云端硬盘未接受同步。请稍后重试。',

    // Editing
    'Edit {what}': '编辑{what}', 'This room is no longer here.': '此房间已不存在。', 'This is no longer here.': '此项已不存在。', 'This room is fixed. Unfix it to move or resize it.': '此房间已固定。要移动或调整大小，请先取消固定。',
    'Fix position': '固定位置', 'Unfix position': '取消固定', 'Position fixed': '位置已固定', 'Position unfixed': '已取消固定', 'Width (m)': '宽度（米）', 'Length (m)': '长度（米）', 'Floor colour': '地面颜色', 'Colour': '颜色',
    'For an L-shaped room, put two rooms side by side.': 'L 形房间可以用两个相邻的房间拼成。', 'Remove room': '移除房间', 'Removed {name}': '已移除{name}', 'Removed': '已移除', 'Moved': '已移动',
    'Removed. Items without a place now: {n}': '已移除。现在没有位置的物品：{n}', 'Items moved to the nearest compartment: {n}': '已移到最近格子的物品：{n}',
    'Turned': '已旋转', 'Turn 90°': '旋转 90°', 'Duplicate': '复制', 'Copied': '已复制', 'See contents': '查看内容', 'Code': '编号', 'Rows': '行数', 'Columns': '列数', 'Width (cm)': '宽（厘米）', 'Depth (cm)': '深（厘米）', 'Height (cm)': '高（厘米）',

    // Item form
    'Edit item': '编辑物品', 'Add an item': '添加物品', 'Take photo': '拍照', 'Choose photos': '选择照片', 'Photos cannot be saved in this view.': '此处无法保存照片。', 'Getting photo storage ready…': '正在准备照片存储…',
    'Saving {photos}…': '正在保存 {photos}…', 'Remove photo': '移除照片', 'Such as “Cordless drill”': '例如“充电电钻”', 'Quantity': '数量', 'Category': '类别', 'Where is it?': '放在哪里？', 'Decide later': '以后再定', 'Loose in {room}': '放在{room}里',
    'Compartment, front view with row 1 at the top': '格子，正面图，第 1 行在最上面', 'Position inside (optional)': '格子内的位置（可选）', 'Which corner, seen from above (optional)': '哪个角落，俯视（可选）',
    'Inside a box or bag? (optional)': '在盒子或袋子里吗？（可选）', 'Such as “Blue box”': '例如“蓝色盒子”', 'Notes and expiry date': '备注和到期日', 'Notes': '备注', 'Expiry date': '到期日',
    'Save changes': '保存更改', 'Save item': '保存物品', 'Save and add another here': '保存并在此继续添加', 'Save as {n} separate items to name later': '保存为 {n} 件单独物品，以后再命名',
    'Add a name or a photo first': '请先填写名称或添加照片', 'Added {name}': '已添加{name}', 'Saved {photos}': '已保存 {photos}', 'This photo could not be saved': '无法保存这张照片',

    // Layout check
    'Layout check': '布局检查', 'No problems found.': '没有发现问题。', 'Comfortable walking and opening space is about 60 cm.': '走动和开门的舒适空间约为 60 厘米。',
    'Show': '查看', 'Turn around': '转向', 'Ignore': '忽略', 'Show ignored again: {n}': '重新显示已忽略的：{n}', 'Ignored': '已忽略',
    '{a} and {b} overlap.': '{a}和{b}重叠。', '{a} stands outside every room.': '{a}在所有房间之外。', '{a} goes through a wall.': '{a}穿过了墙。',
    '{a} faces the wall. Its front should point into the room.': '{a}正面朝墙。正面应朝向房间。',
    '{a} is blocked: {gap} free in front of it, because of {b}.': '{a}被{b}挡住：前方仅有 {gap}。', '{a} is blocked: {gap} free in front of it, because of the wall.': '{a}被墙挡住：前方仅有 {gap}。',
    '{a} is tight: {gap} free in front of it, because of {b}.': '{a}前方较窄：到{b}只有 {gap}。', '{a} is tight: {gap} free in front of it, because of the wall.': '{a}前方较窄：到墙只有 {gap}。',
    '{a} stands in front of {b}.': '{a}挡在{b}前面。',

    // Files and errors
    'Row': '行', 'Column': '列', 'Location': '位置', 'Expires': '到期日', 'Updated': '更新日期',
    'The file was not saved': '文件未保存', 'This is not a backup from this app': '这不是此应用的备份', 'Backup restored': '备份已恢复',
    'Take a photo': '拍照', 'Choose a backup file': '选择备份文件',
    'Storage is full, so the last change was not saved.': '存储空间已满，上次更改未保存。', 'The last change was not saved. Check your connection and try again.': '上次更改未保存。请检查网络后重试。',
    'This browser does not allow the page to save anything, for example in a private window. What you see is only an example.': '此浏览器不允许保存内容，例如在无痕窗口中。你看到的只是示例。',
    'The connection to your saved home was lost. Reload the page to continue.': '与已保存数据的连接已断开。请重新加载页面。', 'Your saved home cannot be reached yet. It will appear as soon as the connection is back.': '暂时无法读取你的家。连接恢复后会自动显示。',
    'You can view this home, but not change it': '你可以查看，但不能更改', 'View only. Only the owner can change this home.': '仅供查看。只有所有者可以更改。',
    'This is an example home.': '这是一个示例。', 'No home plan has been saved yet. It will appear here once it is.': '还没有保存平面图。保存后会显示在这里。', 'Opening your home…': '正在打开你的家…',

    // Furniture
    'Open rack': '置物架', 'Cabinet': '柜子', 'Wardrobe': '衣柜', 'Drawers': '抽屉柜', 'Kitchen counter': '橱柜台面', 'Wall cupboard': '吊柜', 'Fridge': '冰箱', 'Storage box': '收纳箱', 'Table or desk': '桌子', 'Bed': '床', 'Sofa': '沙发', 'Door': '门', 'Window': '窗户',
    'On top': '桌面上', 'Under the bed': '床底下',
    'oak': '橡木色', 'white': '白色', 'charcoal': '炭灰色', 'coral': '珊瑚色', 'green': '绿色', 'sky': '天蓝色', 'plain': '素色', 'wood': '木色', 'tile': '瓷砖色', 'rose': '玫瑰色', 'mint': '薄荷色',

    // Categories
    'Food': '食品', 'Clothes': '衣物', 'Tools': '工具', 'Electronics': '电子产品', 'Documents': '文件', 'Medicine': '药品', 'Cleaning': '清洁用品', 'Toys': '玩具', 'Books': '书籍', 'Sports': '运动', 'Other': '其他',

    // Positions
    'Back left': '后左', 'Back middle': '后中', 'Back right': '后右', 'Front left': '前左', 'Front middle': '前中', 'Front right': '前右',
    'Top left corner': '左上角', 'Top wall': '上方墙边', 'Top right corner': '右上角', 'Left wall': '左侧墙边', 'Middle': '中间', 'Right wall': '右侧墙边', 'Bottom left corner': '左下角', 'Bottom wall': '下方墙边', 'Bottom right corner': '右下角',

    // Rooms and example homes
    'Living room': '客厅', 'Kitchen': '厨房', 'Bedroom': '卧室', 'Bathroom': '浴室', 'Hallway': '走廊', 'Store room': '储物间', 'Office': '书房', 'Kids room': '儿童房', 'Main bedroom': '主卧', 'Second bedroom': '次卧', 'Other room': '其他房间',
    'One bedroom': '一居室', 'Two bedrooms': '两居室', 'One empty room': '一个空房间',
    'Living room rack': '客厅置物架', 'Dining table': '餐桌', 'Bathroom cabinet': '浴室柜', 'Kitchen door': '厨房门', 'Store room rack 1': '储物架 1', 'Store room rack 2': '储物架 2', 'Front door': '大门',
  },
};
