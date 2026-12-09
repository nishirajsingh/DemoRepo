import {Notification} from '../models/index.js';
export async function notify(io,recipientId,message){if(!recipientId)return;const n=await Notification.create({recipientId,message});io.to(String(recipientId)).emit('notification',n);return n}
