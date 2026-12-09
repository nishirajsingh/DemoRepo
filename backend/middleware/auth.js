import jwt from 'jsonwebtoken';import {User} from '../models/index.js';
export async function authenticate(token){const p=jwt.verify(token,process.env.JWT_SECRET,{algorithms:['HS256']});const u=await User.findById(p.sub);if(!u||u.tokenVersion!==p.v)throw Error('Invalid session');return u}
export async function auth(req,res,next){try{req.user=await authenticate(req.headers.authorization?.split(' ')[1]);next()}catch{res.status(401).json({error:'Authentication required'})}}
export const roles=(...allowed)=>(req,res,next)=>allowed.includes(req.user.role)?next():res.status(403).json({error:'Forbidden'});
