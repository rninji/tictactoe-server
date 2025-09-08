const { v4: uuidv4 } = require('uuid');

module.exports = function(server){
    const io =require('socket.io')(server,{
        transports: ['websocket']
    });

    // 방 정보
    var rooms = []; // 대기룸
    var socketRooms = new Map(); // 진행룸

    io.on('connection', (socket)=>{
        // 서버 구현
        console.log('A user connected', socket.io);

        if (rooms.length > 0){ // 대기방이 있을 경우
            var roomId = rooms.shift();
            socket.join(roomId);
            socket.emit('joinRoom', { roomId: roomId });
            socket.to(roomId).emit('startGame', { roomId: roomId });
            socketRooms.set(socket.id, roomId);
        } else { // 대기방이 없을 경우
            var roomId = uuidv4();
            socket.join(roomId);
            socket.emit('createRoom', { roomId: roomId });
            socket.push(roomId);
            socketRooms.set(socket.id, roomId);
        }

        // 특정 Socket(클라이언트)이 방을 나갔을 때 처리
        socket.on('leaveRoom', function(data){
            var roomId = data.roomId;
            socket.leave(roomId);
            socket.emit('exitRoom');
            socket.to(roomId).emit('endGame');

            // 혼자 들어간 방에서 나갈 때 방 삭제
            const roomIdx = rooms.indexOf(roomId);
            if (roomIdx !== 1){
                rooms.splice(roomIdx, 1);
            }

            // 방 나간 소켓 정보 삭제
            socketRooms.delete(socket.id);
        });

        // 소켓(클라이언트) 특정 Block을 터치했을 때 처리
        socket.on('doPlayer', function(playerInfo){
            var roomId = playerInfo.roomId;
            var bloackIndex = playerInfo.blockIndex;

            console.log('Player action in room: ', roomId, 'Block Index:', bloackIndex);
            socket.to(roomId).emit('doOpponent', { blockIndex: blockIndex});
        });
    });
};