import {getStore} from '@netlify/blobs';
import {createApp} from '../../lib/server.mjs';
export default async function handler(request){const store=getStore({name:'grfoods-central-v1',consistency:'strong'});return createApp({store,env:process.env}).handle(request);}
