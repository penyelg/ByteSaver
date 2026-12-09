
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.Drawing
$inputDoc=Get-ChildItem 'C:\Users\WINDOWS 11 PRO\Downloads' -File | Where-Object Length -eq 936675 | Select-Object -First 1
$out=Join-Path $PWD 'ByteSaver_Final_Presentation.pptx'
Copy-Item -LiteralPath 'ByteSaver_Final_Project_Presentation.pptx' -Destination $out
$src=[IO.Compression.ZipFile]::OpenRead($inputDoc.FullName)
$zip=[IO.Compression.ZipFile]::Open($out,'Update')
$changes=@'
{"3":{"1002":"ByteSaver brings local listings, seller information, reservations, and payment updates into one web marketplace for pre-owned PC components in Isabel, Leyte."},"5":{"1201":"Hardware and browser","1202":"Internet-connected computer, tablet, or smartphone with a modern browser. A camera is recommended for listing photos.","1204":"Frontend and development","1205":"React and Vite, with Node.js and npm for development. Vercel hosts the application over HTTPS.","1207":"Backend and database","1208":"Supabase Auth manages sign-in. Supabase hosts the PostgreSQL database for users, listings, carts, and reservations.","1210":"Internet and notifications","1211":"Live data and transactions require internet access. The installed app can load its cached interface offline. Push alerts require browser permission."},"6":{"1202":"Implemented registration, profile setup, marketplace search and filters, listing details, seller tools, carts, payments, and buyer and seller approvals.","1205":"Implemented identity review, listing moderation, and user management.","1207":"Mobile access and updates","1208":"Implemented responsive navigation, reservation updates, and optional browser push notifications."},"7":{"1202":"Create an account, sign in, and complete a profile.","1205":"Submit identity information for administrator review.","1208":"Browse approved items and search, filter, or sort results.","1211":"View photos, price, condition, specifications, description, and seller information.","1214":"Add available listings, review cart items, and remove items.","1217":"Submit and manage your listings. Administrators can review submitted items before publication."},"8":{"1002":"Reservations, updates, and administration","1201":"Reservations and payments","1202":"Buyers reserve listings and proceed through payment. Records track payment and buyer and seller approval.","1204":"Reservation updates","1205":"View reservation progress and receive in-app updates or optional browser push notifications.","1207":"Identity review","1208":"Administrators review identity submissions and record a decision.","1210":"Listing moderation","1211":"Administrators review submitted listings and manage their moderation status.","1213":"User management","1214":"Administrators search user accounts and manage access or verification status."},"9":{"1202":"Supabase Auth manages account sign-in and authentication.","1205":"Supabase policies restrict access based on the signed-in user and permitted actions.","1208":"Administrator approval is required after identity submission before full marketplace access.","1210":"Role and access controls","1211":"Administrator tools require the appropriate role. Suspended accounts have restricted marketplace access.","1213":"Listing moderation","1214":"New listings can be held for review. Unapproved listings are restricted from normal display and related actions.","1216":"","1217":""},"10":{"1202":"Reservation processing checks listing availability and payment state. The system tracks buyer and seller approvals.","1205":"Reservation and payment actions run server-side. The payment webhook checks a configured Xendit verification token.","1207":"Push notification access","1208":"A configured secret is required before the server sends reservation push updates."},"12":{"1202":"External account reference used by users, cart_items, and push_subscriptions.","1205":"Member profile. PK id also references auth.users.id. FK barangay_id → barangays.id.","1208":"Isabel barangay choices. PK id. Referenced by users, listings, and identity_submissions.","1214":"Defines technical detail fields per category. PK id. FK category_id → categories.id."},"13":{"1202":"Hardware items on the marketplace. PK id. FKs seller_id → users.id, category_id → categories.id, barangay_id → barangays.id.","1205":"Listings saved in a memberʼs cart. PK id. FKs user_id → auth.users.id, listing_id → listings.id.","1208":"Reservations, payment status, and transaction completion. PK id. FKs listing_id → listings.id, buyer_id and seller_id → users.id.","1211":"Identity submissions and review results. PK id. FKs user_id and reviewed_by → users.id, barangay_id → barangays.id."},"15":{"1201":"","1202":"","1204":"","1205":""}}
'@ | ConvertFrom-Json -AsHashtable
$p='http://schemas.openxmlformats.org/presentationml/2006/main'
$a='http://schemas.openxmlformats.org/drawingml/2006/main'
$r='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
$pr='http://schemas.openxmlformats.org/package/2006/relationships'
function ReadPart($name){$reader=[IO.StreamReader]::new($zip.GetEntry($name).Open());try{$reader.ReadToEnd()}finally{$reader.Dispose()}}
function WritePart($name,$text){$old=$zip.GetEntry($name);if($old){$old.Delete()};$writer=[IO.StreamWriter]::new($zip.CreateEntry($name).Open());try{$writer.Write($text)}finally{$writer.Dispose()}}
function FindShape($doc,$id){$doc.SelectSingleNode("//*[local-name()='sp'][./*[local-name()='nvSpPr']/*[local-name()='cNvPr']/@id='$id']")}
function SetContent($doc,$id,$value){$shape=FindShape $doc $id;$node=$shape.SelectSingleNode(".//*[local-name()='t']");$node.InnerText=$value}
try{
 [xml]$presentation=ReadPart 'ppt/presentation.xml'
 [xml]$rels=ReadPart 'ppt/_rels/presentation.xml.rels'
 [xml]$types=ReadPart '[Content_Types].xml'
 $list=$presentation.SelectSingleNode("//*[local-name()='sldIdLst']")
 $erdRel=$rels.SelectSingleNode("//*[@Target='slides/slide11.xml']").Id
 $erdItem=$list.ChildNodes | Where-Object {$_.GetAttribute('id',$r) -eq $erdRel}
 [xml]$erd=ReadPart 'ppt/slides/slide11.xml'
 $layoutRel="<Relationship Id='rId1' Target='../slideLayouts/slideLayout7.xml' Type='$r/slideLayout'/>"
 $titles=@('',' (2 of 6)',' (3 of 6)',' (4 of 6)',' (5 of 6)',' (6 of 6)')
 for($j=1;$j -le 6;$j++){
  $num=if($j -eq 1){11}else{14+$j}
  $in=$src.GetEntry("word/media/image$j.png").Open()
  $im=[Drawing.Image]::FromStream($in)
  try{
   $scale=[Math]::Min(16300000/$im.Width,6840000/$im.Height)
   $w=[int]($im.Width*$scale);$h=[int]($im.Height*$scale)
   $x=[int]((18288000-$w)/2);$y=[int](2300000+(6840000-$h)/2)
  }finally{$im.Dispose();$in.Dispose()}
  $in=$src.GetEntry("word/media/image$j.png").Open()
  $target=$zip.CreateEntry("ppt/media/bytesaver-final-erd-$j.png").Open()
  try{$in.CopyTo($target)}finally{$target.Dispose();$in.Dispose()}
  [xml]$slide=$erd.OuterXml
  SetContent $slide 1001 "4.1 Final ERD ($j of 6)"
  $fragment=$slide.CreateDocumentFragment()
  $fragment.InnerXml="<p:pic xmlns:p='$p' xmlns:a='$a' xmlns:r='$r'><p:nvPicPr><p:cNvPr id='1090' name='Final ERD figure $j' descr='Entity relationship diagram from the final project DOCX, figure $j'/><p:cNvPicPr><a:picLocks noChangeAspect='1'/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed='rId2'/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x='$x' y='$y'/><a:ext cx='$w' cy='$h'/></a:xfrm><a:prstGeom prst='rect'><a:avLst/></a:prstGeom></p:spPr></p:pic>"
  [void]$slide.SelectSingleNode("//*[local-name()='spTree']").AppendChild($fragment)
  WritePart "ppt/slides/slide$num.xml" $slide.OuterXml
  WritePart "ppt/slides/_rels/slide$num.xml.rels" "<Relationships xmlns='$pr'>$layoutRel<Relationship Id='rId2' Target='../media/bytesaver-final-erd-$j.png' Type='$r/image'/></Relationships>"
  if($j -gt 1){
   $rid="rIdERD$j"
   $rel=$rels.CreateElement('Relationship',$pr);$rel.SetAttribute('Id',$rid);$rel.SetAttribute('Target',"slides/slide$num.xml");$rel.SetAttribute('Type',"$r/slide");[void]$rels.DocumentElement.AppendChild($rel)
   $item=$presentation.CreateElement('p','sldId',$p);$item.SetAttribute('id',[string](6420+$j));$att=$presentation.CreateAttribute('r','id',$r);$att.Value=$rid;[void]$item.Attributes.Append($att)
   [void]$list.InsertAfter($item,$erdItem);$erdItem=$item
   $override=$types.CreateElement('Override',$types.DocumentElement.NamespaceURI);$override.SetAttribute('PartName',"/ppt/slides/slide$num.xml");$override.SetAttribute('ContentType','application/vnd.openxmlformats-officedocument.presentationml.slide+xml');[void]$types.DocumentElement.AppendChild($override)
  }
 }
 foreach($number in $changes.Keys){
  [xml]$slide=ReadPart "ppt/slides/slide$number.xml"
  foreach($entry in $changes[$number].GetEnumerator()){SetContent $slide $entry.Key $entry.Value}
  if($number -eq '9'){foreach($id in 1215..1217){$node=FindShape $slide $id;[void]$node.ParentNode.RemoveChild($node)}}
  if($number -eq '15'){foreach($id in 1200..1205){$node=FindShape $slide $id;[void]$node.ParentNode.RemoveChild($node)};SetContent $slide 1003 'https://byte-saver.vercel.app'}
  WritePart "ppt/slides/slide$number.xml" $slide.OuterXml
 }
 [xml]$envSlide=ReadPart 'ppt/slides/slide14.xml'
 [xml]$requirements=ReadPart 'ppt/slides/slide5.xml'
 $tree=$envSlide.SelectSingleNode("//*[local-name()='spTree']")
 foreach($id in 1200..1211){[void]$tree.AppendChild($envSlide.ImportNode((FindShape $requirements $id),$true))}
 SetContent $envSlide 1201 'Frontend hosting'
 SetContent $envSlide 1202 'Vercel hosts the React single-page app over HTTPS. The app runs in the userʼs browser.'
 SetContent $envSlide 1204 'Frontend build'
 SetContent $envSlide 1205 'React 19.1.1, Vite 7.1.3, and Node.js v22.19.0.'
 SetContent $envSlide 1207 'Backend and database'
 SetContent $envSlide 1208 'Supabase hosts the backend and PostgreSQL 17.11.0.003 in region ap-northeast-2.'
 SetContent $envSlide 1210 'Client integration'
 SetContent $envSlide 1211 'The app uses the Supabase JavaScript client 2.57.0.'
 WritePart 'ppt/slides/slide14.xml' $envSlide.OuterXml
 $pos=0
 foreach($item in $list.ChildNodes){
  $pos++;$rid=$item.GetAttribute('id',$r);$target=$rels.SelectSingleNode("//*[@Id='$rid']").Target
  $path="ppt/$target"
  [xml]$slide=ReadPart $path
  $counter=$slide.SelectSingleNode("//*[local-name()='t'][contains(text(),' / 15')]")
  if($counter){$counter.InnerText=('{0:00} / 20' -f $pos)}
  WritePart $path $slide.OuterXml
  $title=FindShape $slide 1001
  if($title){"$pos | "+$title.SelectSingleNode(".//*[local-name()='t']").InnerText}
 }
 WritePart 'ppt/presentation.xml' $presentation.OuterXml
 WritePart 'ppt/_rels/presentation.xml.rels' $rels.OuterXml
 WritePart '[Content_Types].xml' $types.OuterXml
}finally{$zip.Dispose();$src.Dispose()}
Get-Item $out | Select-Object FullName,Length | Format-List

