// English keys are stable configuration values as well as the default UI copy.
const words = Object.fromEntries(`Geometry|形体
Motion|动态
Appearance|外观
Sampling|采样
Canvas|画布
Tile Width|单元宽度
Tile Height|单元高度
Curvature|弧度
Base Slant|基础倾斜
Irregularity|不规则度
Row Offset|行偏移
Gap|间隙
Sway Amplitude|摇摆幅度
Sway Frequency|摇摆频率
Curvature Motion|弧度变化
Row Phase|行相位差
Column Phase|列相位差
Motion Coherence|运动协调度
Motion Variation|运动差异
Stretch Amount|伸缩幅度
Motion Mode|运动模式
Uniform|同步摆动
Traveling Wave|行进波
Organic|自然摆动
Alternating Rows|交替行
Stroke Weight|描边宽度
Stroke Color|描边颜色
Stroke Opacity|描边不透明度
Saturation|饱和度
Contrast|对比度
Brightness|亮度
Color Levels|色阶数
Canvas Margin|画布留边
Margin Color|留边颜色
Auto|自动
Custom|自定义
Custom Color|自定义颜色
Edge Clipping|边缘裁切
Off|关闭
On|开启
Sampling Method|采样方式
Average Color|区域平均色
Center Pixel|中心像素
Color Smoothing|颜色平滑度
Sampling FPS|采样帧率
Seed|随机种子
Open Local Video|打开本地视频
Open a video from this device|从此设备选择视频
Save|保存
Export|导出
Save Settings|保存当前参数
Export Settings JSON|导出参数 JSON
Import Settings JSON|导入参数 JSON
Export Image (PNG)|导出图像（PNG）
Export Video|导出视频
Manual recording|手动录制
Stop & download|停止并下载
Resolution|分辨率
Duration|时长
FPS|帧率
Format|格式
Original|原始
Processed|处理后
Split|分屏对比
Full Video|完整视频
3s|3 秒
5s|5 秒
10s|10 秒
Fullscreen|全屏
Reset settings|重置参数
Loop|循环
Freeze Colors|冻结颜色
Sync to Video|同步视频时间
Reference|参考
Textile|织物
Soft Wave|柔波
Graphic|版画
Timeline|时间轴
Play|播放
Video preview|视频预览
Play or pause video|播放或暂停视频
Preview mode|预览模式
Preset|预设
Settings saved|参数已保存
Settings loaded|参数已载入
Invalid settings file|参数文件无效
Storage unavailable|浏览器存储不可用
Unable to decode video. Choose another MP4.|视频解码失败，请选择其他 MP4 文件
Playback failed|无法播放视频
Export failed|导出失败
Exporting video…|正在导出视频…
Recording…|正在录制…
Download ready|已开始下载
Video recording unavailable|当前浏览器无法编码视频
Wait for the video to load|请等待视频加载
Full video duration unavailable|无法获取完整视频时长`.split('\n').map(line=>line.split('|')));
const tips={
 'Canvas Margin':['Equal inset on all sides, measured against the shorter side.','四边等宽，按画布短边的百分比计算。'],
 'Margin Color':['Use the dominant edge color or a custom color.','使用视频边缘主色，或手动指定颜色。'],
 'Custom Color':['Used when Margin Color is Custom.','留边颜色设为自定义时生效。'],
 'Edge Clipping':['Keep the outer contour inside the inset rectangle.','将外轮廓限制在内部矩形中。'],
 'Sampling FPS':['Color samples per second, independent of motion.','每秒更新颜色的次数，与摇摆帧率独立。'],
 'Motion Coherence':['Coordinate motion between neighboring tiles.','控制相邻单元动作的一致程度。'],
 'Color Levels':['Quantize each color channel. Off preserves continuous color.','控制每个颜色通道的色阶，关闭时保留连续色彩。']
};
let language='en';
try{if(localStorage.getItem('cm.language')==='zh')language='zh'}catch{}
const tr=key=>language==='zh'?(words[key]||key):key;
let statusKey='',statusTimer;
function notice(key){statusKey=key;$('status').textContent=tr(key);clearTimeout(statusTimer);
 if(!['Recording…','Exporting video…'].includes(key))statusTimer=setTimeout(()=>{statusKey='';$('status').textContent=''},5000)}
const translatedNodes=[],translatedAttributes=[];
function prepareLanguage(){
 const walker=document.createTreeWalker(document.querySelector('main'),NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){const node=walker.currentNode,key=node.nodeValue.trim();if(words[key]){
 if(node.parentElement.tagName==='OPTION')node.parentElement.value=node.parentElement.value;
 translatedNodes.push([node,key])}}
 for(const el of document.querySelectorAll('[title],[aria-label]'))for(const attr of ['title','aria-label']){
 const key=el.getAttribute(attr);if(words[key])translatedAttributes.push([el,attr,key])}
}
function translate(){
 document.documentElement.lang=language==='zh'?'zh-CN':'en';
 for(const [node,key] of translatedNodes)node.nodeValue=tr(key);
 for(const [el,attr,key] of translatedAttributes)el.setAttribute(attr,tr(key));
 for(const el of document.querySelectorAll('[data-key]'))el.textContent=tr(el.dataset.key);
 for(const [key,tip] of Object.entries(tips))controls[key].input.closest('label').title=tip[language==='zh'?1:0];
 $('record').textContent=tr(job?.manual?'Stop & download':'Manual recording');$('status').textContent=tr(statusKey);
 refresh()
}
Object.assign(tips,{
 'Tile Width':['Horizontal spacing in reference pixels.','以参考画布像素设置单元宽度。'],
 'Tile Height':['Vertical spacing between rows.','调整相邻行之间的垂直距离。'],
 Curvature:['Bend the sides left or right.','控制单元侧边弯曲的方向与程度。'],
 'Base Slant':['Tilt the tile before adding motion.','设置叠加动态前的初始倾角。'],
 Irregularity:['Vary the shape of individual tiles.','改变不同单元间的形态差异。'],
 'Row Offset':['Shift alternating rows horizontally.','水平错开相邻行。'],
 Gap:['Width of the dark separation between tiles.','控制单元间深色间隙的宽度。'],
 'Sway Amplitude':['Horizontal travel of moving tiles.','控制摇摆的水平位移。'],
 'Sway Frequency':['Sway cycles per second.','设置每秒摇摆周期数。'],
 'Curvature Motion':['Animate the bend of each side.','控制侧边弧度随时间变化的幅度。'],
 'Row Phase':['Phase difference between adjacent rows.','设置相邻行的摇摆相位差。'],
 'Column Phase':['Phase difference between adjacent columns.','设置相邻列的摇摆相位差。'],
 'Motion Variation':['Vary local sway timing.','改变局部摇摆节奏的差异。'],
 'Stretch Amount':['Change row height during motion.','控制运动时行高的变化幅度。'],
 'Motion Mode':['Choose the spatial rhythm of the sway.','选择摇摆在网格中传播的方式。'],
 'Stroke Weight':['Width of shared outlines.','调整共享边界的描边宽度。'],
 'Stroke Color':['Choose the outline color.','选择单元轮廓线颜色。'],
 'Stroke Opacity':['Control outline transparency.','控制轮廓线的不透明度。'],
 Saturation:['Adjust the intensity of sampled colors.','调整采样色的鲜艳程度。'],
 Contrast:['Expand or compress tonal differences.','改变明暗色调之间的差异。'],
 Brightness:['Scale sampled color brightness.','提高或降低采样颜色的亮度。'],
 'Sampling Method':['Average a region or read its center.','选择区域平均颜色或中心像素颜色。'],
 'Color Smoothing':['Blend new samples with earlier colors.','将新颜色与之前的采样结果混合。'],
 Seed:['Change the repeatable variation pattern.','更换可重复生成的形态差异分布。']
});
Object.assign(words,{'Geometry Mode':'几何模式','Shared Boundary':'共享边界','Independent Tiles':'独立薄片','Drawing Order':'绘制顺序','Left to Right':'从左到右','Right to Left':'从右到左',Compression:'挤压程度',Overlap:'叠压程度','Individual Variation':'个体运动差异','Row Interlocking':'行间交错','Width Variation':'宽度变化','Height Variation':'长度变化','Motion Propagation':'运动传播','Vertical Color Sampling':'纵向颜色采样',Solid:'单色',Segmented:'分段',Continuous:'连续'});
